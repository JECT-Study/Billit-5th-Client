const CLEANUP_WAIT_MS = 5000;
const CLEANUP_TASK_TIMEOUT_MS = 10000;

export class SocialCleanupPendingError extends Error {
  constructor() {
    super('이전 로그인 정보를 정리하고 있어요. 잠시 후 다시 시도해 주세요.');
  }
}

let pendingCleanup: Promise<void> | null = null;

async function withCleanupTimeout(task: () => Promise<void>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error('탈퇴 후 정리 작업 시간이 초과되었습니다.')),
      CLEANUP_TASK_TIMEOUT_MS,
    );
  });
  try {
    // 시간 초과는 SDK 작업을 취소하지 않는다. 늦은 로그아웃은 재로그인과 겹칠 수 있다.
    await Promise.race([Promise.resolve().then(task), timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// 로그인 화면으로 이동하기 전에 등록해 새 로그인과 이전 정리가 겹치지 않도록 한다.
export function startPostWithdrawalCleanup(tasks: (() => Promise<void>)[]) {
  const previous = pendingCleanup;
  const cleanup = (async () => {
    if (previous) await previous;
    const results = await Promise.allSettled(tasks.map(withCleanupTimeout));
    if (results.some((result) => result.status === 'rejected')) {
      console.warn(
        '탈퇴 후 최근 로그인 정보 또는 소셜 세션을 정리하지 못했습니다.',
      );
    }
  })();
  pendingCleanup = cleanup;
  void cleanup.finally(() => {
    if (pendingCleanup === cleanup) pendingCleanup = null;
  });
}

export async function waitForSocialCleanup() {
  if (!pendingCleanup) return;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new SocialCleanupPendingError()),
      CLEANUP_WAIT_MS,
    );
  });
  try {
    while (pendingCleanup) {
      await Promise.race([pendingCleanup, timeout]);
    }
  } finally {
    if (timer) clearTimeout(timer);
  }
}
