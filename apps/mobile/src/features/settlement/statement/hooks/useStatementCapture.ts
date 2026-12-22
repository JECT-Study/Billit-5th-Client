import { useRef, useState } from 'react';
import type { ScrollView } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { trackStatementShare } from '@/features/settlement/settlementTracking';
import {
  saveStatementImage,
  shareStatementImage,
  type StatementImageResult,
} from '@/features/settlement/statement/services/statementImage';

export function useStatementCapture() {
  const contentRef = useRef<ScrollView>(null);
  const isBusyRef = useRef(false);
  const [isBusy, setIsBusy] = useState(false);

  // 화면 밖으로 스크롤된 부분까지 담으려고 ScrollView 대신 내용 영역 높이로 캡처한다.
  function capture() {
    return captureRef(contentRef, {
      format: 'png',
      result: 'tmpfile',
      snapshotContentContainer: true,
    });
  }

  async function run(
    action: (target: typeof capture) => Promise<StatementImageResult>,
  ) {
    if (isBusyRef.current) return null;
    isBusyRef.current = true;
    setIsBusy(true);
    try {
      const result = await action(capture);
      if (result === 'saved') trackStatementShare('save_image');
      else if (result === 'shared') trackStatementShare('share_image');
      return result;
    } finally {
      isBusyRef.current = false;
      setIsBusy(false);
    }
  }

  return {
    contentRef,
    isBusy,
    save: () => run(saveStatementImage),
    share: () => run(shareStatementImage),
  };
}
