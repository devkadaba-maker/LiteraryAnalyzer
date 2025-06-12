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
    <section className="bg-gradient-to-br from-highlight to-white py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-5xl md:text-6xl font-playfair font-bold text-primary mb-6 leading-tight">
          Discover the Hidden{" "}
          <span className="text-accent">Depths</span>{" "}
          of Literature
        </h2>
        <p className="text-xl text-secondary mb-8 max-w-2xl mx-auto leading-relaxed">
          AI-powered literary analysis that identifies key themes, extracts
          supporting quotes, and explains literary techniques from any text or
          published work.
        </p>
        <Button
          onClick={scrollToAnalyzer}
          size="lg"
          className="bg-accent hover:bg-blue-600 text-white px-8 py-4 text-lg shadow-lg hover:shadow-xl transition-all"
        >
          Start Analyzing
          <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </div>
    </section>
  );
}
