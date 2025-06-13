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
    <section className="relative h-screen flex items-center justify-center overflow-hidden -mt-16">
      {/* Animated Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/30 to-purple-700/30"></div>
        
        {/* Floating Book Icons */}
        <div className="absolute top-20 left-10 opacity-20 animate-bounce">
          <div className="w-12 h-12 bg-white/20 rounded-lg transform rotate-12"></div>
        </div>
        <div className="absolute top-40 right-20 opacity-15 animate-pulse">
          <div className="w-8 h-8 bg-white/20 rounded-full"></div>
        </div>
        <div className="absolute bottom-32 left-20 opacity-25 float-animation">
          <div className="w-16 h-10 bg-white/20 rounded-md transform -rotate-6"></div>
        </div>
        <div className="absolute top-60 right-10 opacity-20 animate-bounce" style={{animationDelay: '1s'}}>
          <div className="w-10 h-14 bg-white/20 rounded-lg transform rotate-45"></div>
        </div>
        <div className="absolute bottom-20 right-40 opacity-15 float-animation" style={{animationDelay: '2s'}}>
          <div className="w-6 h-6 bg-white/20 rounded-full"></div>
        </div>
        
        {/* Moving Lines */}
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-1/4 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse"></div>
          <div className="absolute top-3/4 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse" style={{animationDelay: '1.5s'}}></div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        <h2 className="text-6xl md:text-7xl font-bold text-white mb-8 leading-tight animate-fade-in">
          Discover the Hidden{" "}
          <span className="bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">Depths</span>{" "}
          of Literature
        </h2>
        <p className="text-xl md:text-2xl text-white mb-12 max-w-3xl mx-auto leading-relaxed animate-fade-in-delay">
          AI-powered literary analysis that identifies key themes, extracts
          supporting quotes, and explains literary techniques from any text or
          published work.
        </p>
        <Button
          onClick={scrollToAnalyzer}
          size="lg"
          className="gradient-accent text-white px-12 py-6 text-xl shadow-2xl hover:opacity-90 transition-all duration-300 rounded-2xl animate-fade-in-delay-2 hover:scale-105"
        >
          Start Analyzing
          <ArrowRight className="ml-3 h-6 w-6" />
        </Button>
      </div>
    </section>
  );
}
