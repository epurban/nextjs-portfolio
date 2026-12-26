import { AppStoreLink } from "@/components/AppStoreLink";
import { Github, Linkedin } from "@/components/BrandIcons";
import { ScrollLink } from "@/components/ScrollLink";
import { SkillPool } from "@/components/SkillPool";
import { WidgetStory } from "@/components/WidgetStory";
import { buttonVariants } from "@/components/ui/button";
import { getAppStats } from "@/lib/app-store";
import { cn } from "@/lib/utils";
import {
  AWS,
  ClaudeAI,
  Clerk,
  Cloudflare,
  CSharp,
  CSS3,
  Datadog,
  Docker,
  Firebase,
  FramerDark,
  Git,
  Go,
  HTML5,
  JavaScript,
  Linux,
  N8n,
  NextJs,
  NodeJs,
  OpenAI,
  Playwright,
  PostgreSQL,
  Python,
  React,
  Redis,
  RemixDark,
  Storybook,
  Supabase,
  Swift,
  TailwindCSS,
  Terraform,
  TypeScript,
  VercelDark,
  ViteJS,
  Vitest,
  WebRTC,
} from "developer-icons";
import { Accessibility, ClipboardCheck, Gamepad2, GitFork, Mail, Network, NotebookPen, Plug, ScanSearch, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { existsSync } from "node:fs";
import path from "node:path";

/** In the order the honeycomb highlights them: full-stack and mobile work mixed with agent work first. */
const SKILLS = [
  { name: "React", Icon: React },
  { name: "Next.js", Icon: NextJs },
  { name: "Node.js", Icon: NodeJs },
  { name: "Claude Code", Icon: ClaudeAI },
  { name: "TypeScript", Icon: TypeScript },
  { name: "MCP servers", Icon: Plug },
  { name: "React Native", Icon: React },
  { name: "Parallel agents", Icon: Network },
  { name: "Git worktrees", Icon: GitFork },
  { name: "Remix", Icon: RemixDark },
  { name: "Vercel AI SDK", Icon: Sparkles },
  { name: "Writing AI skills", Icon: NotebookPen },
  { name: "Multiplayer games", Icon: Gamepad2 },
  { name: "Go", Icon: Go },
  { name: "Postgres", Icon: PostgreSQL },
  { name: "Agent code review", Icon: ScanSearch },
  { name: "Redis", Icon: Redis },
  { name: "AWS", Icon: AWS },
  { name: "Playwright", Icon: Playwright },
  { name: "WebRTC", Icon: WebRTC },
  { name: "Datadog", Icon: Datadog },
  { name: "Plan audits", Icon: ClipboardCheck },
  { name: "n8n", Icon: N8n },
  { name: "Tailwind", Icon: TailwindCSS },
  { name: "Supabase", Icon: Supabase },
  { name: "Vitest", Icon: Vitest },
  { name: "Docker", Icon: Docker },
  { name: "Terraform", Icon: Terraform },
  { name: "Storybook", Icon: Storybook },
  { name: "Accessibility", Icon: Accessibility },
  { name: "Vercel", Icon: VercelDark },
  { name: "Codex", Icon: OpenAI },
  { name: "T3 Code", Icon: T3Mark },
  { name: "Python", Icon: Python },
  { name: "Framer Motion", Icon: FramerDark },
  { name: "Vite", Icon: ViteJS },
  { name: "Cloudflare", Icon: Cloudflare },
  { name: "Firebase", Icon: Firebase },
  { name: "Clerk", Icon: Clerk },
  { name: "JavaScript", Icon: JavaScript },
  { name: "Linux", Icon: Linux },
  { name: "Git", Icon: Git },
  { name: "Swift", Icon: Swift },
  { name: "C#", Icon: CSharp },
  { name: "HTML", Icon: HTML5 },
  { name: "CSS", Icon: CSS3 },
].map(({ name, Icon }) => ({ name, icon: <Icon className="size-5" /> }));

/** T3 Code has no icon in either icon package. */
function T3Mark({ className }: { className?: string }) {
  return <span className={cn("flex items-center justify-center text-[15px] font-extrabold leading-none tracking-tighter", className)}>T3</span>;
}

/** Plays in the widget story's phone once `public/` has it. Read at build time. */
const RECORDING = "/merch-widget.mp4";

export default async function Page() {
  const hasRecording = existsSync(path.join(process.cwd(), "public", RECORDING));
  const appStats = await getAppStats();

  return (
    <>
      <section className="mx-3 md:mx-auto md:w-[80vw] lg:w-[90vw] xl:w-[75vw] max-w-[1400px] mt-10 lg:mt-0 mb-6 lg:mb-0 flex flex-col lg:flex-row justify-center lg:justify-between items-center gap-10 lg:min-h-[calc(100vh-50px)]">
        <div className="flex flex-1 flex-col justify-center max-w-xl lg:max-w-3xl">
          <h1 className="mb-8 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tighter">
            <span className="flex items-center gap-3 sm:gap-4">
              <Image src="/avatar.jpeg" width={60} height={60} alt="" className="size-12 sm:size-[60px] shrink-0 rounded-full bg-gray-400 object-cover" priority quality={100} />
              Edward Urban,
            </span>{" "}
            30x engineer.
          </h1>
          <p className="mb-4">{`I'm passionate about creating high quality user experiences and performant applications. I help lead frontend development for DraftKings Pick6, and I harness AI to speed up my team's workflows while maintaining the quality, security and performance that customer-facing software requires. SSR web development is my expertise, and I'm also experienced architecting backend services, APIs and AI workflows, and developing mobile applications.`}</p>
          <div className="flex flex-wrap items-center gap-2">
            <ScrollLink to="my-work" className={buttonVariants({ size: "lg" })}>
              See my work
            </ScrollLink>
            <Link
              href="https://github.com/epurban"
              target="_blank"
              aria-label="Check out my public projects"
              title="Check out my public projects"
              className={cn(buttonVariants({ variant: "outline" }), "flex items-center gap-2 w-10 h-10 cursor-pointer")}
            >
              <Github className="h-5 w-5" />
            </Link>
            <Link
              href="https://www.linkedin.com/in/epurban"
              target="_blank"
              aria-label="Connect with me on LinkedIn"
              title="Connect with me on LinkedIn"
              className={cn(buttonVariants({ variant: "outline" }), "flex items-center gap-2 w-10 h-10 cursor-pointer")}
            >
              <Linkedin className="h-5 w-5" />
            </Link>
            <Link
              href="mailto:edurbancodes@gmail.com"
              aria-label="Shoot me an email"
              title="Shoot me an email"
              className={cn(buttonVariants({ variant: "outline" }), "flex items-center gap-2 w-10 h-10 cursor-pointer")}
            >
              <Mail className="h-5 w-5" />
            </Link>
          </div>
        </div>
        <SkillPool skills={SKILLS} />
      </section>
      <section id="my-work" tabIndex={-1} className="scroll-mt-[50px] outline-none -mx-2 md:mx-0 border-t border-border px-5 md:px-0 py-16 md:py-20">
        <div className="mx-auto md:w-[80vw] lg:w-[90vw] xl:w-[75vw] max-w-[1400px]">
          <WidgetStory recording={hasRecording ? RECORDING : undefined} appLink={<AppStoreLink stats={appStats} />} />
        </div>
      </section>
    </>
  );
}
