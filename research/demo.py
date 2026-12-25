from research.environment.cyber_env import CyberEnv


def defend(obs):
    """Restore isolated hosts with alerts, reconnect after recovery."""
    h = len(obs["observation"])
    for j, (alert, off, busy, _) in enumerate(obs["observation"]):
        if busy:
            continue
        if off:
            return 1 + (3 if alert else 4) * h + j
        if alert:
            return 1 + 2 * h + j
    return 0


def run(seed=42):
    env = CyberEnv()
    obs, _ = env.reset(seed)
    while env.agents:
        actions = {a: defend(o) for a, o in obs.items()}
        obs, rewards, _, _, _ = env.step(actions)
        yield (
            env.time,
            int(env.bad.sum()),
            int(env.off.sum()),
            next(iter(rewards.values())),
        )


if __name__ == "__main__":
    print("étape,compromises,isolées,récompense_collective")
    for row in run():
        print(*row, sep=",")
