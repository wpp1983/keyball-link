const REPO = 'Yowkees/keyball-link';
const ISSUES_URL      = `https://github.com/${REPO}/issues/new`;
const DISCUSSIONS_URL = `https://github.com/${REPO}/discussions`;

export function FeedbackTab() {
  return (
    <div className="feedback-tab">
      <p className="feedback-intro">

        欢迎反馈这套工具和 Keyball 的使用体验，你的意见会帮助我们继续改进。
      </p>

      {/* 不具合・エラー報告 */}
      <section className="feedback-card">
        <div className="feedback-card__icon">🐛</div>
        <div className="feedback-card__body">
          <h2 className="feedback-card__title">报告问题</h2>
          <p className="feedback-card__desc">

            如果应用无法运行、设置无法保存或页面显示异常，请通过 GitHub Issues 报告。
            请尽量写明操作步骤、预期结果和实际现象。
          </p>
          <a className="btn btn--primary feedback-card__btn" href={ISSUES_URL} target="_blank" rel="noopener noreferrer">

            新建 GitHub Issue ↗
          </a>
        </div>
      </section>

      {/* 要望・アイデア */}
      <section className="feedback-card">
        <div className="feedback-card__icon">💡</div>
        <div className="feedback-card__body">
          <h2 className="feedback-card__title">功能建议</h2>
          <p className="feedback-card__desc">

            如果你有新功能或硬件改进想法，可以发布到 GitHub Discussions。
            也可以浏览其他人的提议，并用 👍 表示支持。
          </p>
          <ul className="feedback-examples">
            <li>希望增加无线连接方案</li>
            <li>希望提供更精简的版本</li>
            <li>希望提供外壳或相关配件</li>
            <li>希望在配置器中增加某项功能</li>
          </ul>
          <a className="btn btn--primary feedback-card__btn" href={DISCUSSIONS_URL} target="_blank" rel="noopener noreferrer">

            打开 GitHub Discussions ↗
          </a>
        </div>
      </section>

      <p className="feedback-note">

        发布内容需要免费的 GitHub 账号。
      </p>
    </div>
  );
}
