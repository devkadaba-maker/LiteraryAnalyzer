import Header from "@/components/header";
import Hero from "@/components/hero";
import AnalysisInterface from "@/components/analysis-interface";
import Features from "@/components/features";
import Footer from "@/components/footer";

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <Hero />
      <AnalysisInterface />
      <Features />
      <Footer />
    </div>
  );
}
