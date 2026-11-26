"""Reviewed scope: Kooki media worker only; credentials and DB schema are never deployed."""
import pathlib, subprocess, os, json, tarfile, io, fcntl, re, datetime, time
BASE = pathlib.Path('/opt/dbe-devops/kooki-worker')
REPO = 'git@github.com:jonatasismael1/kooki.git'
SERVICE = 'dbe-kooki-media_runtime'

def run(args, **kw):
    return subprocess.run(args, check=True, capture_output=True, text=True,
                          timeout=kw.pop('timeout', 120), **kw).stdout.strip()

def health():
    for cid in run(['docker', 'ps', '-q', '--filter', 'label=com.docker.swarm.service.name=' + SERVICE]).splitlines():
        try:
            return json.loads(run(['docker', 'exec', cid, 'node', '-e',
                "fetch('http://127.0.0.1:8080/health').then(r=>r.text()).then(console.log)"]))
        except Exception:
            continue
    return None

def main():
    lock = (BASE / 'deploy.lock').open('a')
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    env = dict(os.environ, GIT_SSH_COMMAND='ssh -i ' + str(BASE / 'github-ro-key') +
               ' -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=' + str(BASE / 'github-known-hosts'))
    repo = BASE / 'repo.git'
    if not repo.exists():
        run(['git', 'clone', '--bare', '--filter=blob:none', REPO, str(repo)], env=env, timeout=180)
    assert run(['git', '--git-dir', str(repo), 'remote', 'get-url', 'origin']) == REPO
    run(['git', '--git-dir', str(repo), 'fetch', 'origin', 'main'], env=env, timeout=180)
    sha = run(['git', '--git-dir', str(repo), 'rev-parse', 'FETCH_HEAD'])
    assert re.fullmatch('[0-9a-f]{40}', sha)
    marker, failed = BASE / 'deployed.json', BASE / 'failed.json'
    if marker.exists() and json.loads(marker.read_text()).get('commit') == sha:
        return
    if failed.exists():
        f = json.loads(failed.read_text())
        if f.get('commit') == sha and time.time() - f.get('timestamp', 0) < 900:
            return
    current = health()
    assert current and current.get('status') == 'ok'
    if current.get('active_jobs', 1) != 0:
        return  # Never interrupt a recipe import to publish a new version.
    work = BASE / ('release-' + sha[:12]); work.mkdir(mode=0o700, exist_ok=True)
    archive = subprocess.check_output(['git', '--git-dir', str(repo), 'archive', sha], env=env, timeout=180)
    with tarfile.open(fileobj=io.BytesIO(archive)) as t:
        for m in t.getmembers():
            assert not m.issym() and not m.islnk() and not m.name.startswith('/') and '..' not in pathlib.PurePosixPath(m.name).parts
        t.extractall(work, filter='data')
    tag, old = 'dbe-kooki-media:' + sha, None
    try:
        logpath = work / 'deploy-build.log'
        with logpath.open('w') as log:
            logpath.chmod(0o600)
            subprocess.run(['docker', 'build', '--cpu-shares', '256', '--memory', '1g',
                '--build-arg', 'SOURCE_COMMIT=' + sha, '-f', str(work / 'infra/contabo/Dockerfile.worker'),
                '-t', tag, str(work)], stdout=log, stderr=subprocess.STDOUT, check=True, timeout=900)
        # Recheck after the build, before starting the stop-first update.
        if (health() or {}).get('active_jobs', 1) != 0:
            return
        spec = json.loads(run(['docker', 'service', 'inspect', SERVICE]))[0]['Spec']
        old = spec['TaskTemplate']['ContainerSpec']['Image']
        assert old.startswith('dbe-kooki-media:')
        (BASE / ('rollback-' + datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ') + '.json')).write_text(json.dumps({'image': old, 'commit': sha}))
        run(['docker', 'service', 'update', '--no-resolve-image', '--image', tag,
             '--update-order', 'stop-first', '--update-failure-action', 'rollback', SERVICE], timeout=1200)
        candidate, deadline = None, time.monotonic() + 45
        while time.monotonic() < deadline:
            candidate = health()
            if candidate and candidate.get('source') == sha and candidate.get('ai_gateway') is True and candidate.get('enabled') == current.get('enabled'):
                break
            time.sleep(2)
        assert candidate and candidate.get('source') == sha, 'Expected release not healthy'
    except Exception:
        if old:
            subprocess.run(['docker', 'service', 'update', '--no-resolve-image', '--image', old, SERVICE], capture_output=True, timeout=1200)
        failed.write_text(json.dumps({'commit': sha, 'timestamp': time.time()}))
        raise
    marker.write_text(json.dumps({'commit': sha, 'image': tag, 'utc': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'health': candidate}))
    print(json.dumps({'deployed': sha, 'scope': 'kooki-media-only'}))

if __name__ == '__main__':
    try:
        main()
    except BlockingIOError:
        pass
    except Exception as error:
        print(json.dumps({'failed': True, 'error_class': type(error).__name__}))
        raise SystemExit(1)
