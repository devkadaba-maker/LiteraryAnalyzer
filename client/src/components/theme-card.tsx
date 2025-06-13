import { Card, CardContent } from "@/components/ui/card";
import { QuoteIcon, Wrench } from "lucide-react";
import type { Theme } from "@shared/schema";

interface ThemeCardProps {
  theme: Theme;
  index: number;
}

export default function ThemeCard({ theme, index }: ThemeCardProps) {
  const neonColors = [
    "from-cyan-400 to-blue-500",
    "from-purple-400 to-pink-500", 
    "from-green-400 to-cyan-500",
    "from-orange-400 to-red-500",
    "from-violet-400 to-purple-500",
    "from-pink-400 to-rose-500",
  ];

  const glowColors = [
    "shadow-cyan-500/50",
    "shadow-purple-500/50",
    "shadow-green-500/50", 
    "shadow-orange-500/50",
    "shadow-violet-500/50",
    "shadow-pink-500/50",
  ];

  const gradientClass = neonColors[index % neonColors.length];
  const glowClass = glowColors[index % glowColors.length];

  return (
    <Card className={`glass-card neon-border scan-animation overflow-hidden ${glowClass} shadow-2xl`}>
      <div className={`bg-gradient-to-r ${gradientClass} p-6 holographic`}>
        <h4 className="text-2xl font-cyber font-bold text-white neon-text mb-2">
          {theme.title.toUpperCase()}
        </h4>
        <p className="text-white/90 font-mono text-sm">{theme.description}</p>
      </div>

      <CardContent className="p-8 glass-card">
        {/* Supporting Quotes */}
        {theme.quotes && theme.quotes.length > 0 && (
          <div className="mb-8">
            <h5 className="text-lg font-cyber font-semibold text-accent mb-4 flex items-center neon-text">
              <QuoteIcon className="mr-2 h-5 w-5 text-accent" />
              SUPPORTING EVIDENCE
            </h5>
            <div className="space-y-6">
              {theme.quotes.map((quote, quoteIndex) => (
                <blockquote
                  key={quoteIndex}
                  className="glass-card neon-border p-6 rounded-lg circuit-pattern"
                >
                  <p className="font-mono text-lg text-primary italic mb-3">
                    "{quote.text}"
                  </p>
                  <p className="text-sm font-mono text-secondary mb-4">
                    {quote.lineNumbers && (
                      <strong className="text-accent">[LINE {quote.lineNumbers}]: </strong>
                    )}
                    {quote.context}
                  </p>
                  {quote.technique && (
                    <div className="glass-card p-3 rounded neon-border">
                      <div className="flex items-center mb-1">
                        <Wrench className="mr-2 h-4 w-4 text-accent" />
                        <span className="font-cyber font-semibold text-accent text-sm">
                          {quote.technique.name.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-secondary">
                        {'>'} {quote.technique.description}
                      </p>
                    </div>
                  )}
                </blockquote>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
