// Firebase(Authentication + Firestore)の初期化とログインをまとめたモジュール。
// CDN経由のモジュール版SDKを使う(npm/ビルド環境を持たないこのアプリの方針に合わせるため)。
// 2026-12-23: 匿名の自動ログインをやめ、ほかのアプリと同じ合言葉のログインに戻した。
// (匿名のままだと、このURLを知っている人なら誰でも通帳の明細を読み書きできてしまうため)
// 合言葉は最初に1回だけ。その後はこの端末がログインを覚えている。
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut,
} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';
import { firebaseConfig } from './firebaseConfig.js';

const AUTH_EMAIL = 'izakayakura@icloud.com'; // ほかのアプリと共通のログイン

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

function loginMessage(err) {
  const code = String(err?.code || '');
  if (/wrong-password|invalid-credential|invalid-login/.test(code)) return '合言葉が違います。もう一度入れてください。';
  if (/too-many-requests/.test(code)) return '間違いが続いたため、しばらく入れません。数分たってからもう一度入れてください。';
  if (/network/.test(code)) return 'インターネットにつながっていません。つながってから、もう一度押してください。';
  return `ログインできませんでした(${code || '原因不明'})`;
}

function showLogin() {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#f5f6f8;z-index:1000;padding:16px;';
  box.innerHTML = `
    <form style="background:#fff;border-radius:12px;box-shadow:0 2px 12px rgba(0,0,0,.12);padding:24px;width:100%;max-width:340px;box-sizing:border-box;">
      <h1 style="font-size:18px;margin:0 0 8px;color:#111827;">通帳アプリ</h1>
      <label for="tsucho-login-pw" style="display:block;font-size:14px;color:#374151;margin-bottom:10px;">合言葉を入れてください(ほかのアプリと同じ合言葉です。この端末では最初の1回だけ)</label>
      <input id="tsucho-login-pw" type="password" autocomplete="current-password" required style="width:100%;box-sizing:border-box;font-size:16px;padding:10px;border:1px solid #9ca3af;border-radius:8px;">
      <div role="alert" style="color:#b91c1c;font-size:14px;min-height:20px;margin:8px 0;"></div>
      <button type="submit" style="width:100%;font-size:16px;padding:11px;border:0;border-radius:8px;background:#0f766e;color:#fff;cursor:pointer;">開く</button>
    </form>`;
  const form = box.querySelector('form');
  const input = box.querySelector('input');
  const alertEl = box.querySelector('[role="alert"]');
  const button = box.querySelector('button');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertEl.textContent = '';
    button.disabled = true;
    try {
      await signInWithEmailAndPassword(auth, AUTH_EMAIL, input.value);
    } catch (err) {
      alertEl.textContent = loginMessage(err);
      input.select();
    } finally {
      button.disabled = false;
    }
  });
  document.body.appendChild(box);
  input.focus();
  return box;
}

/**
 * 合言葉でログイン済みになるまで待つ。未ログイン(以前の匿名ログインが残っている端末も含む)なら合言葉の画面を出す。
 * @returns {Promise<void>} ログインが確認できたら解決する
 */
export function requireLogin() {
  return new Promise((resolve) => {
    let box = null;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && !user.isAnonymous) {
        unsubscribe();
        box?.remove();
        resolve();
      } else if (!box) {
        box = showLogin();
      }
    });
  });
}

export function logout() {
  return signOut(auth);
}
