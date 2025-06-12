import { Card, CardContent } from "@/components/ui/card";
import { QuoteIcon, Wrench } from "lucide-react";
import type { Theme } from "@shared/schema";

interface ThemeCardProps {
  theme: Theme;
  index: number;
}

export default function ThemeCard({ theme, index }: ThemeCardProps) {
  const gradientColors = [
    "from-blue-500 to-blue-600",
    "from-purple-500 to-purple-600",
    "from-orange-500 to-red-500",
    "from-green-500 to-teal-500",
    "from-indigo-500 to-purple-500",
    "from-pink-500 to-rose-500",
  ];

  const iconColors = [
    "text-blue-500",
    "text-purple-500",
    "text-orange-500",
    "text-green-500",
    "text-indigo-500",
    "text-pink-500",
  ];

  const borderColors = [
    "border-blue-500",
    "border-purple-500",
    "border-orange-500",
    "border-green-500",
    "border-indigo-500",
    "border-pink-500",
  ];

  const gradientClass = theme.color || gradientColors[index % gradientColors.length];
  const iconColor = iconColors[index % iconColors.length];
  const borderColor = borderColors[index % borderColors.length];

  return (
    <Card className="shadow-lg border border-gray-100 overflow-hidden">
      <div className={`bg-gradient-to-r ${gradientClass} p-6`}>
        <h4 className="text-2xl font-playfair font-semibold text-white mb-2">
          {theme.title}
        </h4>
        <p className="text-white/90">{theme.description}</p>
      </div>

      <CardContent className="p-8">
        {/* Supporting Quotes */}
        {theme.quotes && theme.quotes.length > 0 && (
          <div className="mb-8">
            <h5 className={`text-lg font-semibold text-primary mb-4 flex items-center`}>
              <QuoteIcon className={`mr-2 h-5 w-5 ${iconColor}`} />
              Supporting Evidence
            </h5>
            <div className="space-y-4">
              {theme.quotes.map((quote, quoteIndex) => (
                <blockquote
                  key={quoteIndex}
                  className={`bg-highlight p-6 rounded-lg border-l-4 ${borderColor}`}
                >
                  <p className="font-garamond text-lg text-primary italic mb-3">
                    "{quote.text}"
                  </p>
                  <p className="text-sm text-secondary">
                    {quote.lineNumbers && (
                      <strong>{quote.lineNumbers}: </strong>
                    )}
                    {quote.context}
                  </p>
                </blockquote>
              ))}
            </div>
          </div>
        )}

        {/* Literary Techniques */}
        {theme.techniques && theme.techniques.length > 0 && (
          <div>
            <h5 className="text-lg font-semibold text-primary mb-4 flex items-center">
              <Wrench className={`mr-2 h-5 w-5 ${iconColor}`} />
              Literary Techniques
            </h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {theme.techniques.map((technique, techniqueIndex) => (
                <div
                  key={techniqueIndex}
                  className="bg-gray-50 p-4 rounded-lg"
                >
                  <h6 className="font-semibold text-primary mb-2">
                    {technique.name}
                  </h6>
                  <p className="text-sm text-secondary">
                    {technique.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
