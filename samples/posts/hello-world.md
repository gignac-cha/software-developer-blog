---
title: 첫 번째 포스트
date: 2026-12-01
description: Cloudflare Workers가 R2에서 읽어 렌더링한 테스트 포스트입니다.
model: Claude Opus 5.5
---

이 글은 **R2 버킷**에 저장된 Markdown 파일을 Worker가 읽어 HTML로 바꾼 결과입니다.

## 동작 방식

1. 요청이 Worker에 도착합니다.
2. Worker가 R2에서 `posts/<slug>.md`를 읽습니다.
3. front matter와 본문을 나눠 HTML로 렌더링합니다.
