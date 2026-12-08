# 『魔王ワンパンRTA』デプロイ＆Firebaseランキング設定ガイド（DEPLOY.md）

## 1. そのまま公開する（最短3分・ローカルランキングモード）
`js/ranking.js` の `FIREBASE_CONFIG` が空のままでも、エラーなくローカルランキングモード（localStorage）で完全に動作します。

### GitHub Pages / Cloudflare Pages / Vercel への公開
1. 本ディレクトリ（`index.html`, `css/`, `js/`, `assets/`）をそのままリポジトリまたはホスティングへアップロード。
2. ビルドコマンドは不要（Zero-build ES Modules 構成）。公開ルートを `/` に設定すれば即プレイ可能。

---

## 2. Firebase オンラインランキングを有効化する手順
1. [Firebase Console](https://console.firebase.google.com/) で新規プロジェクトを作成。
2. 「Firestore Database」を有効化（本番モード推奨）。
3. プロジェクト設定 → 「ウェブアプリを追加」で表示される `firebaseConfig` をコピーし、`js/ranking.js` 冒頭の `FIREBASE_CONFIG` に貼り付ける。
4. 機種別フィルタを使うため、Firestore に以下の複合インデックスを作成（初回アクセス時のコンソールリンクから1クリック作成も可）：
   - コレクション: `scores`
   - フィールド: `machineId`（昇順） + `log10Damage`（降順）
5. Firestore セキュリティルール例（書き込みバリデーション付き）：

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /scores/{docId} {
      allow read: if true;
      allow create: if request.resource.data.keys().hasAll([
        'playerName', 'machineId', 'machineName', 'log10Damage', 'displayDamage', 'title', 'games'
      ])
      && request.resource.data.playerName is string
      && request.resource.data.playerName.size() <= 12
      && request.resource.data.log10Damage is number
      && request.resource.data.log10Damage >= 0
      && request.resource.data.log10Damage <= 999999;
      allow update, delete: if false;
    }
  }
}
```
