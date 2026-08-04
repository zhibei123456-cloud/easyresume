import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/app/components/shared/LegalPage";

export const metadata: Metadata = { title: "隐私说明" };

export default function PrivacyPage() {
  return (
    <LegalPage title="隐私说明" updatedAt="2026 年 8 月 3 日">
      <LegalSection title="两种保存方式">
        <p>
          本地模式无需登录，简历正文和设置仅保存在当前浏览器的本地数据库中，不会由我们上传。清除浏览器数据、更换浏览器或设备可能导致本地内容丢失，建议定期导出 JSON 备份。
        </p>
        <p>
          云端模式需要登录。为实现跨设备访问，我们会保存你的账号标识、简历内容、更新时间及你主动上传的头像。
        </p>
      </LegalSection>
      <LegalSection title="我们如何使用信息">
        <p>
          信息仅用于提供编辑、保存、同步、导入导出和故障排查等产品能力。我们不会出售简历内容，也不会把简历用于广告画像。
        </p>
      </LegalSection>
      <LegalSection title="头像与导出文件">
        <p>
          本地模式中的头像与正文一起保存在浏览器内。云端模式中的头像保存在独立对象存储中，并仅允许对应账号访问。PDF 由浏览器的打印能力生成，导出的文件由你自行保管。
        </p>
      </LegalSection>
      <LegalSection title="删除与保留">
        <p>
          你可以随时删除单份简历。云端简历删除后，关联头像会一并移除；本地数据则可在工作台中删除或通过浏览器设置清除。
        </p>
      </LegalSection>
      <LegalSection title="安全建议">
        <p>
          简历通常包含手机号、邮箱和工作经历等敏感信息。请只在可信设备上使用，导出后避免通过公开链接分享，并在共用设备使用结束后退出账号。
        </p>
      </LegalSection>
    </LegalPage>
  );
}
