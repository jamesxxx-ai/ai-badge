import React from "react";
import {
  Terminal,
  Sparkles,
  Bot,
  Code2,
  Cpu,
  Wind,
  Workflow,
} from "lucide-react";

export function ToolIcon({
  iconKey,
  className = "h-5 w-5",
}: {
  iconKey: string;
  className?: string;
}) {
  const key = iconKey.toLowerCase();
  if (key.includes("cursor")) return <Code2 className={className} />;
  if (key.includes("claude")) return <Sparkles className={className} />;
  if (key.includes("gemini")) return <Terminal className={className} />;
  if (key.includes("codex")) return <Cpu className={className} />;
  if (key.includes("windsurf")) return <Wind className={className} />;
  if (key.includes("chatgpt")) return <Bot className={className} />;
  if (key.includes("cline")) return <Workflow className={className} />;
  return <Terminal className={className} />;
}
