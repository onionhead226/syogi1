# 将棋 - Shogi Game

CPU対戦の将棋アプリ。和風BGM・王手演出付き。

## 機能

- 難易度選択（初心者・中級者・上級者）
- 先後選択
- 和風BGM（Web Audio API でプログラム生成 / 著作権フリー）
- 王手の演出（バナー表示・太鼓SE・音声「王手！」）

## ローカルで動かす

```bash
npm install
npm run dev
```

ブラウザで http://localhost:5173 を開く。

## ビルド

```bash
npm run build
```

`dist/` フォルダに静的ファイルが出力される。

---

## GitHub & Vercel デプロイ手順

### 1. GitHub にリポジトリを作成してプッシュ

事前に [Git](https://git-scm.com/) と [GitHub アカウント](https://github.com/) が必要です。

```bash
# このフォルダで初期化
git init
git add .
git commit -m "Initial commit"

# GitHub で新しいリポジトリを作成 (例: shogi-app) してから
git branch -M main
git remote add origin https://github.com/【あなたのユーザー名】/shogi-app.git
git push -u origin main
```

### 2. Vercel にデプロイ

1. [https://vercel.com](https://vercel.com) にアクセスして GitHub アカウントでサインイン
2. ダッシュボードで **「Add New...」→「Project」**
3. **「Import Git Repository」** から先ほどプッシュした `shogi-app` を選んで **Import**
4. 設定画面が出るが、Vite は自動検出されるのでそのまま **Deploy** を押すだけ
   - Framework Preset: `Vite`（自動検出）
   - Build Command: `npm run build`（デフォルト）
   - Output Directory: `dist`（デフォルト）
5. 1〜2分でビルドが完了し、`https://shogi-app-xxxx.vercel.app` のURLが発行される

### 3. 以降の更新

`main` ブランチに push すると Vercel が自動で再デプロイします。

```bash
git add .
git commit -m "更新内容"
git push
```

## 注意

- BGMはブラウザの自動再生制限により、**最初のタップ/クリック後**から鳴り始めます
- 「王手！」の音声は、端末に日本語音声が入っている場合に発声されます（iOS・Android標準では入っています）
