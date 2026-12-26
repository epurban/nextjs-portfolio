import type { AppStats } from "@/lib/app-store";
import { APP_STORE_URL } from "@/lib/app-store";
import Image from "next/image";

/** Links to the DraftKings Sports app. Without its numbers, it is only a link. */
export const AppStoreLink = ({ stats }: { stats: AppStats | null }) => (
  <a
    href={APP_STORE_URL}
    target="_blank"
    rel="noreferrer"
    className="group mt-5 inline-flex min-h-11 items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
  >
    {stats && <Image src={stats.icon} width={48} height={48} alt="" className="size-12 shrink-0 rounded-[11px]" />}
    <span>
      <span className="block font-semibold underline underline-offset-4 group-hover:text-blue-500">DraftKings Sports on the App Store</span>
      {stats && (
        <span className="block text-muted-foreground">
          {stats.stars} stars from {stats.ratings} ratings{stats.rank && `, #${stats.rank} free app in Sports`}
        </span>
      )}
    </span>
  </a>
);
