import { PlatformSelector } from "@/components/download/platform-selector";

import s from "../account.module.css";

export default function AccountDownloadsPage() {
  return (
    <div>
      <h1 className="display-section">Downloads</h1>
      <p className={s.lead}>Get YO Voice on any device.</p>
      <div className="mt-6">
        <PlatformSelector />
      </div>
    </div>
  );
}
