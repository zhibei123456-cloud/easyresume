import styles from "./workspace.module.css";

export interface LandingPageProps {
  /** 本地工作台入口。 */
  localHref?: string;
}

const FEATURES = [
  {
    index: "01",
    title: "边写边看，排版不靠猜",
    description:
      "内容编辑与 A4 预览实时联动，字号、间距、主题和模块顺序都能随手调整。",
  },
  {
    index: "02",
    title: "一份资料，多种表达",
    description:
      "针对不同岗位保留多份简历，快速复制版本，再为每个机会做有重点的改写。",
  },
  {
    index: "03",
    title: "数据由你掌握",
    description:
      "本地模式无需注册，内容只保存在当前设备；也可导入、导出 JSON 随时迁移。",
  },
  {
    index: "04",
    title: "中文与英文都自然",
    description:
      "面向中英文履历设计字段、日期和版式，让双语求职不再从空白文档重新开始。",
  },
];

const STEPS = [
  ["填写", "把经历、项目与技能放进结构化编辑器。"],
  ["打磨", "调整重点与版式，随时检查最终页面。"],
  ["投递", "导出清晰 PDF，为下一次机会保存独立版本。"],
] as const;

export function LandingPage({ localHref = "/local" }: LandingPageProps) {
  return (
    <div className={styles.landingRoot}>
      <header className={styles.landingHeader}>
        <a className={styles.brand} href="#top" aria-label="简页首页">
          <span className={styles.brandMark} aria-hidden="true">
            简
          </span>
          <span>简页</span>
        </a>

        <nav className={styles.landingNav} aria-label="主要导航">
          <a href="#features">功能</a>
          <a href="#local-mode">本地模式</a>
          <a className={styles.navCta} href={localHref}>
            进入工作台
          </a>
        </nav>
      </header>

      <main id="top">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>
              <span aria-hidden="true">✦</span> 让每段经历被好好看见
            </p>
            <h1 id="hero-title">
              写一份更像你的
              <span>专业简历</span>
            </h1>
            <p className={styles.heroLead}>
              从内容到版式，在一个安静、清晰的工作台里完成。无需设计经验，也不必把隐私交出去。
            </p>
            <div className={styles.heroActions}>
              <a className={styles.primaryButton} href={localHref}>
                免费开始创作 <span aria-hidden="true">→</span>
              </a>
              <a className={styles.secondaryButton} href="#features">
                先看看功能
              </a>
            </div>
            <p className={styles.heroNote}>
              <span aria-hidden="true">✓</span> 无需信用卡
              <span aria-hidden="true">✓</span> 可离线整理
              <span aria-hidden="true">✓</span> 随时导出
            </p>
          </div>

          <div className={styles.heroVisual} aria-hidden="true">
            <div className={styles.visualGlow} />
            <div className={styles.editorMock}>
              <div className={styles.mockToolbar}>
                <span />
                <span />
                <span />
                <b>正在编辑 · 产品经理简历</b>
              </div>
              <div className={styles.mockBody}>
                <div className={styles.mockSidebar}>
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <div className={styles.mockPaper}>
                  <div className={styles.mockPerson}>
                    <div>
                      <strong>林 知夏</strong>
                      <span>PRODUCT MANAGER</span>
                    </div>
                    <i />
                  </div>
                  <div className={styles.mockRule} />
                  <b className={styles.mockHeading}>工作经历</b>
                  <div className={styles.mockLineWide} />
                  <div className={styles.mockLine} />
                  <div className={styles.mockLineShort} />
                  <b className={styles.mockHeading}>项目经历</b>
                  <div className={styles.mockLineWide} />
                  <div className={styles.mockLine} />
                  <div className={styles.mockTags}>
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
                <div className={styles.mockControls}>
                  <b>版式设置</b>
                  <span />
                  <span />
                  <div>
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              </div>
            </div>
            <div className={styles.floatingBadgeTop}>A4 实时预览</div>
            <div className={styles.floatingBadgeBottom}>
              <span aria-hidden="true">✓</span>
              自动保存
            </div>
          </div>
        </section>

        <section className={styles.promiseStrip} aria-label="产品特点">
          <span>本地优先</span>
          <i aria-hidden="true" />
          <span>专注写作</span>
          <i aria-hidden="true" />
          <span>灵活排版</span>
          <i aria-hidden="true" />
          <span>清晰导出</span>
        </section>

        <section className={styles.featuresSection} id="features" aria-labelledby="features-title">
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>从第一行到最后一页</p>
            <h2 id="features-title">把注意力放回你的经历</h2>
            <p>工具负责琐碎的排版与整理，你只需要决定什么最值得被看见。</p>
          </div>
          <div className={styles.featureGrid}>
            {FEATURES.map((feature) => (
              <article className={styles.featureCard} key={feature.index}>
                <span>{feature.index}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.localSection} id="local-mode" aria-labelledby="local-title">
          <div className={styles.localCard}>
            <div className={styles.localCopy}>
              <p className={styles.eyebrow}>LOCAL FIRST · 本地优先</p>
              <h2 id="local-title">不注册，也能完整使用</h2>
              <p>
                选择本地模式，简历内容仅保存在这台设备的浏览器中。创建、编辑、复制、导入与导出照常可用，不上传个人信息。
              </p>
              <ul>
                <li>
                  <span aria-hidden="true">✓</span> 适合先体验或处理敏感信息
                </li>
                <li>
                  <span aria-hidden="true">✓</span> JSON 备份让迁移更安心
                </li>
                <li>
                  <span aria-hidden="true">✓</span> 无需注册登录，打开就能写
                </li>
              </ul>
              <a className={styles.lightButton} href={localHref}>
                进入本地工作台 <span aria-hidden="true">→</span>
              </a>
            </div>

            <div className={styles.localIllustration} aria-hidden="true">
              <div className={styles.deviceFrame}>
                <div className={styles.deviceCamera} />
                <div className={styles.deviceScreen}>
                  <span>你的简历</span>
                  <strong>只在当前设备</strong>
                  <div className={styles.lockShape}>
                    <i />
                  </div>
                  <small>LOCAL STORAGE</small>
                </div>
              </div>
              <div className={styles.privateChip}>隐私已保护</div>
            </div>
          </div>
        </section>

        <section className={styles.stepsSection} aria-labelledby="steps-title">
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>简单三步</p>
            <h2 id="steps-title">从空白到可以投递</h2>
          </div>
          <ol className={styles.stepsList}>
            {STEPS.map(([title, detail], index) => (
              <li key={title}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.finalCta} aria-labelledby="final-cta-title">
          <div>
            <p className={styles.eyebrow}>下一次机会，值得认真准备</p>
            <h2 id="final-cta-title">今天就开始写你的新简历</h2>
          </div>
          <a className={styles.primaryButton} href={localHref}>
            免费开始 <span aria-hidden="true">→</span>
          </a>
        </section>
      </main>

      <footer className={styles.landingFooter}>
        <a className={styles.brand} href="#top" aria-label="返回页面顶部">
          <span className={styles.brandMark} aria-hidden="true">
            简
          </span>
          <span>简页</span>
        </a>
        <p>认真整理经历，轻松呈现价值。</p>
        <nav aria-label="页脚导航">
          <a href="#features">功能</a>
          <a href="/privacy">隐私</a>
          <a href="/terms">条款</a>
          <a href={localHref}>工作台</a>
        </nav>
        <small>© {new Date().getFullYear()} 简页</small>
      </footer>
    </div>
  );
}

export default LandingPage;
