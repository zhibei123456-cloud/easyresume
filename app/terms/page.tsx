import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/app/components/shared/LegalPage";

export const metadata: Metadata = { title: "使用条款" };

export default function TermsPage() {
  return (
    <LegalPage title="使用条款" updatedAt="2026 年 8 月 3 日">
      <LegalSection title="服务范围">
        <p>
          简页提供简历创建、编辑、保存、导入、导出与排版预览功能。你可以选择无需登录的本地模式，或使用账号登录云端模式。
        </p>
      </LegalSection>
      <LegalSection title="你的内容">
        <p>
          你保留对自己填写和上传内容的权利，同时应确保内容真实、合法，并有权使用其中的文字与图片。请勿利用本服务制作违法、侵权或误导性材料。
        </p>
      </LegalSection>
      <LegalSection title="备份与可用性">
        <p>
          我们会尽力保持服务稳定，但不承诺永久不间断。对于重要简历，请定期导出 JSON 和 PDF 备份。本地模式的数据安全取决于你的浏览器和设备环境。
        </p>
      </LegalSection>
      <LegalSection title="功能调整">
        <p>
          我们可能为改善体验而更新排版、字段或存储方式。涉及数据格式升级时，会尽可能保持向后兼容并提供清晰提示。
        </p>
      </LegalSection>
      <LegalSection title="责任边界">
        <p>
          本服务是内容与排版工具，不提供招聘结果、法律、财务或职业资格保证。你应在投递前自行核对内容准确性和最终 PDF 效果。
        </p>
      </LegalSection>
    </LegalPage>
  );
}
