# MOTIVATED コーポレートサイトの運用

## この Mac で確認する

1. ターミナルを開き、次のコマンドで作業フォルダに移動します。
   ```sh
   cd "$HOME/Documents/GitHub/MOTIVATED-Inc."
   ```
2. 初回と依存関係の更新後は `npm ci`、続いて `npm run setup:browsers` を実行します。Node.js 24 と Python 3.10 以上を使用します。
3. 編集中は `npm run dev` で [編集用プレビュー](http://127.0.0.1:8766/) を開きます。Cloudflare で配信する内容を確認するときは別のターミナルで `npm run preview:dist` を実行し、[公開ファイルのプレビュー](http://127.0.0.1:8787/) を開きます。元ファイルを編集したら `npm run build` で公開ファイルを作り直し、ブラウザを再読み込みします。
4. `npm run test:dist` で全件検証し、`npx playwright show-report .verification/report` で結果とスクリーンショットを開きます。赤いテストを選択すると原因を確認できます。

## 公開するファイル

`npm run build` で Astro が `scripts/public-files.json` に記載されたファイルだけを `dist` に生成します。新規ページ・画像を公開するときは、この一覧にサイトルートからのパスを追加します。公開ファイルに含まれる文章・ソースは誰でも取得できるため、認証情報はサイトの HTML、CSS、画像などに書き込まないでください。

Astro のページルートは既存 HTML をそのまま描画します。ディレクトリのトップ、画像・CSS・転送定義は Astro の静的エンドポイントが従来と同じファイル名で出力します。ページ本体の編集先は既存の HTML ファイルです。

Wrangler は `wrangler.jsonc` の指定に従い `dist` だけを読み込みます。既存の .html、旧URLの301、ディレクトリのトップを維持します。問い合わせの送信先は現在未設定で、診断はブラウザ内で完結します。

## Cloudflare を GitHub につなぐ手順

**事前準備**　この手順は、変更が検証を通り、対象ブランチを GitHub に送信する承認を得てから使います。Cloudflare 上の確認URLも外部からアクセスできるため、その作成は別途承認を受けます。

1. Cloudflare にログインし、左メニューの **Workers & Pages** から **Create application** を開き、GitHub リポジトリから Worker を作成する項目を選びます。既存の同名 Worker を使う場合は、その Worker の **Settings → Builds** から Git を接続します。
2. GitHub の認証画面で **Only select repositories** を選び、`seiichiokura/MOTIVATED-Inc.` だけを許可します。リポジトリ名の末尾にはピリオドがあります。
3. 次の表の値を入力します。作成画面で設定できない項目は Worker の **Settings → Builds** にあります。

   | 項目 | 入力する値 |
   |---|---|
   | Worker 名 | `motivated-corporate-site` |
   | プロジェクトの場所（Root directory） | リポジトリ直下 |
   | Production branch | `main` |
   | Build command | `npm run build` |
   | Deploy command（確認期間中） | `npm run build`。main の処理をローカルファイルの生成で終える |
   | Node.js バージョン | ビルド環境変数 `NODE_VERSION` に `24` |
   | Enable Preview Builds | 確認URLの作成を承認した後に有効化 |
   | Preview command | `npx wrangler preview` |

4. 初回画面の **Save and Deploy** は通常、作成と初回デプロイを開始します。ここで作業を止め、初回 Worker 作成・デプロイの可否を確認してください。既存 Worker の設定を変更する場合も、確認期間中の Deploy command が上表の値であることを確認します。初回作成にデプロイが必須と表示された場合は、本番公開の承認が取れるまで初回作成を保留します。
5. 確認URL作成の承認後、GitHub Desktop で確認用ブランチを選び、承認されたコミットを Push します。Cloudflare の **Builds** で同じコミットを開き、完了後に **Previews** またはビルドログに表示される URL をコピーします。Preview 用の workers.dev ホストを使用できます。独自ドメインや DNS の操作は不要です。
6. Chrome のシークレットウィンドウで URL を開きます。トップ・研修の動画、日英切替、旧URLの転送、問い合わせフォームを確認します。自動検証は同じコミットをチェックアウトした Mac で、下記の URL 部分をコピーした確認URLに置き換えて実行します。フォームの本送信は行いません。
   ```sh
   SITE_TEST_URL='https://ここを確認URLに置換' npm test
   ```
   アクセス制限や認証画面により自動テストがサイトに到達できない場合、その条件は未検証として記録します。
7. 本番公開は別の操作です。本番公開が明示承認された時点で、本番対象コミットとテスト結果を照合し、Deploy command を `npx wrangler deploy` に設定します。この設定では、以降 main への Push やマージが公開を起動します。以降も承認を毎回必要とする運用では、main への反映を承認後に限定してください。

[Cloudflare のビルド設定](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [確認用ブランチと Preview](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)

## GitHub で変更をたどる・元に戻す

1. 作業を始める前に GitHub Desktop の **Current Repository** と **Current Branch** を確認します。**History** で基準にするコミットを選び、右クリックして SHA をコピーします。今回の準備前のコミットは `95e01f5` です。未コミットのローカル作業はそのコミットには含まれません。
2. 変更は作業ブランチにまとめます。**Changes** で差分を開き、公開ファイルと設定を確認します。全件合格と秘密情報の確認後、内容が分かる名前でコミットします。GitHub に送る前には Push の承認を得ます。変更の説明にテスト結果・確認URL・対象コミットを記録します。
3. GitHub ではリポジトリの **Commits** から変更内容と日時を確認できます。Cloudflare のビルドにも同じコミットが記録されます。
4. 取り消す場合は GitHub Desktop で復元用ブランチを作り、**History** から対象コミットを右クリックして **Revert Changes in Commit** を選びます。元の履歴を残したまま取り消し用のコミットができます。複数件なら新しい順に取り消します。
5. 復元後も `npm run test:dist` で全件検証し、復元コミットの SHA・結果を記録します。GitHub への反映・Cloudflare 本番への反映にはそれぞれ承認が必要です。ローカルでの復元だけでは公開サイトは切り替わりません。

[GitHub Desktop でコミットを取り消す](https://docs.github.com/en/desktop/managing-commits/reverting-a-commit-in-github-desktop)

## 確認URLで公開範囲も検査する

ローカルでは `npm run preview:dist` を起動したまま、別のターミナルで `npm run verify:assets` を実行します。Cloudflare の確認URLでは、対象のコミットで `npm run build` を実行してから `SITE_TEST_URL='確認URL' npm run verify:assets` を実行します。公開ファイルの応答内容、ディレクトリのトップ、旧URLとクエリの引き継ぎ、開発用パスの404を確認できます。

## Vimeo の匿名再生を確認する

トップと研修ページは同じ Vimeo 動画（1041646103）を使用しています。確認URLを Chrome のシークレットウィンドウで開き、Vimeo にログインしていない状態でトップと研修ページを確認します。Playwright は再生ボタンをクリックせず再生が始まり、ミュート状態の映像が背景を覆い、再生位置が末尾から先頭へ戻ることを検証します。

プレーヤーがサインインを求める場合は、動画所有者の画面で視聴公開範囲、埋め込み許可ホスト、コンテンツのレーティング、限定公開の場合は Vimeo が生成する埋め込みURLを確認します。ドメインを限定する場合は利用する確認URLのホストも照合します。設定変更後はシークレットウィンドウで再確認します。

[Vimeo のプレーヤーエラーの案内](https://help.vimeo.com/hc/en-us/articles/12425812280081-Troubleshoot-player-error-messages) · [Vimeo の埋め込み設定](https://help.vimeo.com/hc/en-us/articles/12426259908881-How-to-embed-my-video)

ローカルで本番に近い HTTPS 条件を使う場合は `SITE_DIST_HTTPS=1 npm run test:dist` を実行します。自己署名証明書の許容は、このローカルモードだけに適用します。

Vimeo の実再生とページの画像比較は同じテストで行います。Vimeo 内の Cloudflare スクリプトによる親フレームへのアクセス拒否はレポートの `Vimeo iframe diagnostics` に残ります。画像比較では撮影時だけ背景動画をマスクし、トップの写真と表示アニメーションを固定します。画像の寸法は厳密に比較し、文字や輪郭の微小な描画差は全画素の0.07%まで許容します。

## Astro 移行前後を比較する

移行前の基準は GitHub の `baseline/cloudflare-static-site` にあるコミット `eaf26c9` です。Astro の生成物は、移行前の配信ファイルと同じパスで出力します。Cloudflare は `wrangler.jsonc` の `previews` 設定を使い、`npx wrangler preview` で確認用環境を作成できます。

1. `npm run preview:dist` で [Astro のローカルプレビュー](http://127.0.0.1:8787/) を開きます。
2. `npm run verify:assets` で、Astro の公開ファイル、旧URL、非公開パスを照合します。移行前の Cloudflare URL と内容を比較する場合は、その URL を `SITE_TEST_URL` に指定します。
3. `SITE_DIST_HTTPS=1 npm run test:dist` で、既存の基準画像とブラウザで比較します。移行結果の確認中は `--update-snapshots` を付けずに実行します。
