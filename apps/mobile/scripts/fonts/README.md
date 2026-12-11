# Billit Sans 빌드

SUIT는 한글 11,172자를 모두 cmap에 등록하지만 8,504자는 윤곽선이 비어 있어 빈칸으로 보입니다. 빈 글자만 Noto Sans KR에서 가져와 SUIT 한글 크기에 맞춘 뒤 `BillitSans-*.ttf`로 저장합니다.

원본 폰트는 레포 밖 임시 디렉터리에 받습니다.

```bash
WORK=$(mktemp -d)
mkdir -p "$WORK/suit" "$WORK/noto"
curl -sSL -o "$WORK/suit/SUIT-ttf.zip" https://github.com/sun-typeface/SUIT/releases/latest/download/SUIT-ttf.zip
unzip -q "$WORK/suit/SUIT-ttf.zip" -d "$WORK/suit"
(cd "$WORK/noto" && npm pack @expo-google-fonts/noto-sans-kr && tar xzf *.tgz)

python3 -m venv "$WORK/venv"
"$WORK/venv/bin/pip" install -r apps/mobile/scripts/fonts/requirements.txt

"$WORK/venv/bin/python" -I apps/mobile/scripts/fonts/build_billit_sans.py \
  --suit-dir "$WORK/suit" \
  --noto-dir "$WORK/noto/package" \
  --out-dir packages/fonts
```

굵기마다 빈 한글 수, 맞춤 배율·이동값, 11,172자 커버 여부, 파일 크기를 출력하고, 하나라도 부족하면 종료 코드 1로 끝납니다.

라이선스: 두 폰트 모두 SIL OFL 1.1이고 원문은 `packages/fonts/licenses/`에 있습니다. Reserved Font Name(`SUIT`, `Source`)은 수정본 이름에 쓸 수 없습니다.

결과 확인: 개발 빌드에서 `/dev/fonts` 화면을 엽니다.
