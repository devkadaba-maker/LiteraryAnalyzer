import { Card, CardContent } from "@/components/ui/card";
import { QuoteIcon, Wrench } from "lucide-react";
import type { Theme } from "@shared/schema";

interface ThemeCardProps {
  theme: Theme;
  index: number;
}

export default function ThemeCard({ theme, index }: ThemeCardProps) {
  const modernColors = [
    "from-blue-500 to-purple-600",
    "from-purple-500 to-pink-600", 
    "from-green-500 to-blue-600",
    "from-orange-500 to-red-600",
    "from-violet-500 to-purple-600",
    "from-pink-500 to-rose-600",
  ];

  const gradientClass = modernColors[index % modernColors.length];

  return (
    <Card className="modern-card overflow-hidden shadow-xl float-animation">
      <div className={`bg-gradient-to-r ${gradientClass} p-6`}>
        <h4 className="text-2xl font-bold text-white mb-2">
          {theme.title}
        </h4>
        <p className="text-white/90 text-sm">{theme.description}</p>
      </div>

      <CardContent className="p-8 bg-white">
        {/* Supporting Quotes */}
        {theme.quotes && theme.quotes.length > 0 && (
          <div className="mb-8">
            <h5 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <QuoteIcon className="mr-2 h-5 w-5 text-primary" />
              Supporting Evidence
            </h5>
            <div className="space-y-6">
              {theme.quotes.map((quote, quoteIndex) => (
                <blockquote
                  key={quoteIndex}
                  className="bg-gray-50 border-l-4 border-primary p-6 rounded-lg"
                >
                  <p className="text-lg text-gray-700 italic mb-3">
                    "{quote.text}"
                  </p>
                  <p className="text-sm text-gray-600 mb-4">
                    {quote.lineNumbers && (
                      <strong className="text-primary">Line {quote.lineNumbers}: </strong>
                    )}
                    {quote.context}
                  </p>
                  {quote.technique && (
                    <div className="bg-white p-3 rounded border border-gray-200">
                      <div className="flex items-center mb-1">
                        <Wrench className="mr-2 h-4 w-4 text-primary" />
                        <span className="font-semibold text-primary text-sm">
                          {quote.technique.name}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600">
                        {quote.technique.description}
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
