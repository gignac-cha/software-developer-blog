# software-developer-blog

테스트용 블로그 프로토타입입니다. Cloudflare Worker가 R2 버킷에서 Markdown 포스트를 읽어 HTML로 렌더링합니다. 사이트 프레임워크는 쓰지 않습니다.

## 구조

- `sources/index.ts`: Worker 진입점. `/`는 포스트 목록, `/posts/<slug>`는 포스트 본문
- `sources/post.ts`: R2에서 `posts/<slug>.md`를 나열하고 읽고 front matter를 파싱
- `sources/page.ts`: HTML 레이아웃 (Markdown 변환은 `marked`)
- `samples/posts/`: 샘플 포스트
- `scripts/upload-sample-posts.ts`: 샘플 포스트를 R2에 업로드

R2 버킷: `software-developer-blog-posts`, 바인딩 이름: `POSTS`

## 포스트 형식

```markdown
---
title: 제목
date: 2026-12-01
description: 목록에 보이는 요약
---

본문 (Markdown)
```

## 로컬 실행

```bash
pnpm install
pnpm seed:local      # 로컬 R2 시뮬레이터에 샘플 업로드
pnpm development     # http://localhost:8787
```

## 배포

### GitHub Actions (권장)

저장소 Settings → Secrets and variables → Actions에 다음 두 개를 추가하면, `main`에 push하거나 `deploy` 워크플로를 수동 실행할 때 버킷 생성(없을 때만) → 샘플 업로드 → Worker 배포가 진행됩니다.

- `CLOUDFLARE_API_TOKEN`: 권한 `Workers Scripts: Edit`, `Workers R2 Storage: Edit` (Account 범위)
- `CLOUDFLARE_ACCOUNT_ID`

### 직접 배포

```bash
pnpm exec wrangler login
pnpm exec wrangler r2 bucket create software-developer-blog-posts
pnpm seed:remote
pnpm run deploy      # `pnpm deploy`는 pnpm 내장 명령이라 `run`을 붙입니다
```

배포 주소: `https://software-developer-blog-prototype.<계정 workers.dev 서브도메인>.workers.dev`
