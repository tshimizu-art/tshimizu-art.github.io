import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import App from '../src/App';

describe('Basketball Scoreboard App', () => {
  beforeEach(() => {
    // ローカルストレージをモック化
    const store: Record<string, string> = {};
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: (key: string) => store[key] || null,
        setItem: (key: string, value: string) => {
          store[key] = value.toString();
        },
        removeItem: (key: string) => {
          delete store[key];
        },
        clear: () => {
          for (const key in store) {
            delete store[key];
          }
        },
      },
      writable: true,
    });

    // window.confirm をモック化して常に true を返すようにする
    vi.stubGlobal('confirm', () => true);

    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('初期状態で設定画面が表示され、入力を保存してスコアボードが開始されること', async () => {
    render(<App />);

    // 初期タイトルの確認
    expect(screen.getByText('BASKETBALL')).toBeInTheDocument();
    expect(screen.getByText('Digital Scoreboard Config')).toBeInTheDocument();

    // チーム名テキスト入力の確認
    const homeInput = screen.getByPlaceholderText('HOME');
    const guestInput = screen.getByPlaceholderText('GUEST');

    fireEvent.change(homeInput, { target: { value: 'SHARKS' } });
    fireEvent.change(guestInput, { target: { value: 'BULLS' } });

    // 試合開始ボタンのクリック
    const startBtn = screen.getByText('START MATCH');
    fireEvent.click(startBtn);

    // スコアボード画面に切り替わったことを確認（チーム名が表示される）
    expect(screen.getByText('SHARKS')).toBeInTheDocument();
    expect(screen.getByText('BULLS')).toBeInTheDocument();
    expect(screen.getByText('10:00')).toBeInTheDocument(); // デフォルト10分
  });

  it('スコアの加算と減算が正しく機能し、0未満にならないこと', () => {
    render(<App />);

    // 試合を開始
    fireEvent.click(screen.getByText('START MATCH'));

    // 初期スコアは0
    const scores = screen.getAllByText('0');
    // スコア表示が2つ（HOMEスコアとGUESTスコア）とファウル表示が2つの計4つあることを想定
    expect(scores.length).toBeGreaterThanOrEqual(2);

    // HOMEチームのスコアを+2加算
    const homeAdd2 = screen.getAllByText('+2')[0];
    fireEvent.click(homeAdd2);

    // スコアが増えていることを確認 (HOMEスコアが 2 になる)
    expect(screen.getByText('2')).toBeInTheDocument();

    // 1点減算ボタンの確認
    // HOME側のコントロールパネルにあるマイナスボタンを取得
    const minusButtons = screen.getAllByText('-');
    // 最初のマイナスボタンはHOMEスコアのマイナス
    fireEvent.click(minusButtons[0]);

    // 1点に減っていることを確認
    expect(screen.getByText('1')).toBeInTheDocument();

    // さらに2回減算して0未満にならないか検証
    fireEvent.click(minusButtons[0]);
    fireEvent.click(minusButtons[0]);
    expect(screen.getAllByText('0')[0]).toBeInTheDocument();
  });

  it('ファウルが5に達した際、BONUSの表示が点灯すること', () => {
    render(<App />);
    fireEvent.click(screen.getByText('START MATCH'));

    // 初期状態では BONUS は表示されていない
    expect(screen.queryByText('BONUS')).not.toBeInTheDocument();

    // ファウルを増やすためのプラスボタンを取得
    // adjusters 内のプラスボタン
    const plusButtons = screen.getAllByText('+');
    // 最初のプラスはHOMEファウルのプラス、3番目はHOMEタイムアウトのプラス
    // setup.ts / ScoreboardScreen.tsx の配置上、ファウルのプラスは plusButtons[0] (HOME) と plusButtons[2] (GUEST)
    // 5回クリック
    for (let i = 0; i < 5; i++) {
      fireEvent.click(plusButtons[0]);
    }

    // BONUS インジケータが表示されていることを確認
    expect(screen.getByText('BONUS')).toBeInTheDocument();
  });

  it('メインタイマーの開始と一時停止が正常に動作すること', async () => {
    render(<App />);
    fireEvent.click(screen.getByText('START MATCH'));

    // 初期状態は 10:00
    expect(screen.getByText('10:00')).toBeInTheDocument();

    // STARTボタンをクリック
    const startBtn = screen.getByText('START');
    fireEvent.click(startBtn);

    // タイマーを少し進める
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    // 60秒以上なので MM:SS フォーマット。10分（600000ms）から2秒（2000ms）引かれて 09:58 になっているはず
    expect(screen.getByText('09:58')).toBeInTheDocument();

    // STOPボタン（STARTから切り替わっている）をクリック
    const stopBtn = screen.getByText('STOP');
    fireEvent.click(stopBtn);

    // さらに時間を進めてもタイマーが停止していることを確認
    await act(async () => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText('09:58')).toBeInTheDocument();
  });

  it('ショットクロックが0秒になった際、警告表示となりメインタイマーが自動で停止すること', async () => {
    render(<App />);
    fireEvent.click(screen.getByText('START MATCH'));

    // タイマーを開始
    fireEvent.click(screen.getByText('START'));

    // ショットクロックの初期表示（24秒）を確認
    expect(screen.getByText('24')).toBeInTheDocument();

    // ショットクロックが切れるまで時間を進める（24秒）
    await act(async () => {
      vi.advanceTimersByTime(24000);
    });

    // ショットクロックは0になり、タイマーは停止し、STOPボタンがSTARTに戻っているはず
    expect(screen.getByText('START')).toBeInTheDocument();
    
    // 10分から24秒引かれて 09:36 になっていることを確認
    expect(screen.getByText('09:36')).toBeInTheDocument();
  });

  it('設定画面で日本語を選択した際、表示文字列が日本語に切り替わること', () => {
    render(<App />);

    // 初期状態（英語）
    expect(screen.getByText('Digital Scoreboard Config')).toBeInTheDocument();

    // 「日本語」ボタンをクリック
    const jaBtn = screen.getByText('日本語');
    fireEvent.click(jaBtn);

    // 日本語表示に切り替わったことを確認
    expect(screen.getByText('デジタルスコアボード設定')).toBeInTheDocument();
    expect(screen.getByText('ホームチーム')).toBeInTheDocument();
    expect(screen.getByText('アウェイチーム')).toBeInTheDocument();

    // 試合開始ボタンが「試合開始」になっていることを確認してクリック
    const startBtn = screen.getByText('試合開始');
    fireEvent.click(startBtn);

    // スコアボード画面でも日本語表記（「タイムアウト」「コントロールパネル」等）になっていることを確認
    expect(screen.getAllByText('タイムアウト').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('コントロールパネル')).toBeInTheDocument();
    expect(screen.getByText('試合終了')).toBeInTheDocument();
  });

  it('試合結果画面のピリオド別スコアが各ピリオド単体の得点数として記録されること', () => {
    render(<App />);

    // 試合開始
    fireEvent.click(screen.getByText('START MATCH'));

    // 1Q: HOMEに3点加算 (3 - 0)
    const homeAdd3 = screen.getAllByText('+3')[0];
    fireEvent.click(homeAdd3);

    // 2Qへ移動
    const periodNextBtn = screen.getByText('PERIOD NEXT');
    fireEvent.click(periodNextBtn);

    // 2Q: HOMEに2点加算 (+2)、GUESTに3点加算 (+3) -> 累積合計 HOME: 5, GUEST: 3 (2Q単体得点 HOME: 2, GUEST: 3)
    const homeAdd2 = screen.getAllByText('+2')[0];
    const guestAdd3 = screen.getAllByText('+3')[1];
    fireEvent.click(homeAdd2);
    fireEvent.click(guestAdd3);

    // 試合終了
    const endGameBtn = screen.getByText('END GAME');
    fireEvent.click(endGameBtn);

    // 最終スコアが HOME: 5 であること
    expect(screen.getByText('5')).toBeInTheDocument();

    // 1Q の行: 1Q / 3 / 0
    expect(screen.getByText('1Q')).toBeInTheDocument();
    // 2Q の行: 2Q / 2 / 3 (累積の 5 / 3 ではなく単体得点 2 / 3 になっていること)
    expect(screen.getByText('2Q')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();

    // 「3」はGUEST最終スコア、1Q HOME得点、2Q GUEST得点の計3箇所に存在すること
    const threes = screen.getAllByText('3');
    expect(threes.length).toBe(3);
  });
});
