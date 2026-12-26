"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { APP_STORE_URL, type AppStats } from "@/lib/app-store";
import { cn } from "@/lib/utils";
import Image from "next/image";

/** The DraftKings Sports app's icon, for next to its name. */
export const AppIcon = ({ className }: { className?: string }) => (
  <Image src="/draftkings-sports.png" width={72} height={72} alt="" className={cn("shrink-0 rounded-[23%]", className)} />
);

/** The DraftKings Sports app's name, linked to the App Store. Hovering over it shows its numbers there, if Apple gave them. */
export const AppStoreLink = ({ stats }: { stats: AppStats | null }) => {
  const link = (
    <a
      href={APP_STORE_URL}
      target="_blank"
      rel="noreferrer"
      className="rounded-sm underline decoration-2 underline-offset-[6px] outline-none hover:text-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      DraftKings Sports app
    </a>
  );
  if (!stats) return link;

  const summary = `${stats.stars} stars from ${stats.ratings} ratings${stats.rank ? `, #${stats.rank} free app in Sports` : ""}`;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      {/* The label is what screen readers get. Without it they would get a second copy of the link. */}
      <TooltipContent side="bottom" sideOffset={6} aria-label={summary} className="rounded-xl p-0 text-sm">
        <a href={APP_STORE_URL} target="_blank" rel="noreferrer" tabIndex={-1} className="flex items-center gap-3 p-3 pr-4">
          <AppIcon className="size-12" />
          <span>
            <span className="block font-semibold underline underline-offset-4">DraftKings Sports on the App Store</span>
            <span className="block opacity-75">{summary}</span>
          </span>
        </a>
      </TooltipContent>
    </Tooltip>
  );
};
