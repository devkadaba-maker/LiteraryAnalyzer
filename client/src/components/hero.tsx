import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Hero() {
  const scrollToAnalyzer = () => {
    const element = document.getElementById("analyze");
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section className="relative py-32 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-purple-700/20"></div>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        <h2 className="text-5xl md:text-6xl font-bold text-white mb-6 leading-tight">
          Discover the Hidden{" "}
          <span className="gradient-text bg-white text-transparent bg-clip-text">Depths</span>{" "}
          of Literature
        </h2>
        <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto leading-relaxed">
          AI-powered literary analysis that identifies key themes, extracts
          supporting quotes, and explains literary techniques from any text or
          published work.
        </p>
        <Button
          onClick={scrollToAnalyzer}
          size="lg"
          className="gradient-accent text-white px-8 py-4 text-lg shadow-lg hover:opacity-90 transition-opacity rounded-xl"
        >
          Start Analyzing
          <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </div>
    </section>
  );
}
