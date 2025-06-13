import { Search, Quote, Wrench, FileText } from "lucide-react";

export default function Features() {
  const features = [
    {
      icon: Search,
      title: "Theme Identification",
      description: "AI identifies 3-4 major themes with precision and context",
      color: "bg-accent",
    },
    {
      icon: Quote,
      title: "Quote Extraction",
      description: "Automatically finds relevant supporting evidence from the text",
      color: "bg-purple-500",
    },
    {
      icon: Wrench,
      title: "Literary Techniques",
      description: "Detects and explains metaphors, symbolism, and other devices",
      color: "bg-orange-500",
    },
    {
      icon: FileText,
      title: "Detailed Reports",
      description: "Comprehensive analysis with clear explanations and examples",
      color: "bg-green-500",
    },
  ];

  return (
    <section id="features" className="py-16 bg-highlight text-[#000000]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-[#2b3245]">
        <div className="text-center mb-12">
          <h3 className="text-3xl font-playfair font-semibold text-primary mb-4">
            Powered by Advanced AI
          </h3>
          <p className="text-secondary text-lg max-w-2xl mx-auto">
            Our sophisticated analysis engine combines natural language processing
            with literary scholarship
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div key={index} className="text-center">
                <div
                  className={`${feature.color} text-white rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4`}
                >
                  <Icon className="h-8 w-8" />
                </div>
                <h4 className="font-semibold text-primary mb-2">
                  {feature.title}
                </h4>
                <p className="text-sm text-[#2b3245]">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
