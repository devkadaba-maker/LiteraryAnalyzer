import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Search, Edit, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import ThemeCard from "./theme-card";
import type { Analysis, AnalyzeRequest } from "@shared/schema";

export default function AnalysisInterface() {
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    sourceText: "",
  });
  const [currentAnalysisId, setCurrentAnalysisId] = useState<number | null>(null);
  const { toast } = useToast();

  const { data: currentAnalysis, isLoading: analysisLoading } = useQuery<Analysis>({
    queryKey: ["/api/analyses", currentAnalysisId],
    enabled: !!currentAnalysisId,
  });

  const analyzeMutation = useMutation({
    mutationFn: async (data: AnalyzeRequest) => {
      const response = await apiRequest("POST", "/api/analyze", data);
      return response.json();
    },
    onSuccess: (analysis: Analysis) => {
      setCurrentAnalysisId(analysis.id);
      queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
      toast({
        title: "Analysis Complete",
        description: "Your literary analysis has been generated successfully.",
      });
      
      // Scroll to results
      setTimeout(() => {
        const element = document.getElementById("analysisResults");
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 100);
    },
    onError: (error: Error) => {
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze the text. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (!formData.sourceText.trim()) {
      toast({
        title: "Text Required",
        description: "Please enter some text to analyze.",
        variant: "destructive",
      });
      return;
    }

    if (formData.sourceText.trim().length < 50) {
      toast({
        title: "Text Too Short",
        description: "Please enter at least 50 characters for meaningful analysis.",
        variant: "destructive",
      });
      return;
    }

    analyzeMutation.mutate({
      title: formData.title || undefined,
      author: formData.author || undefined,
      sourceText: formData.sourceText,
    });
  };

  return (
    <section id="analyze" className="py-16 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Analysis Input Card */}
        <Card className="shadow-lg border border-gray-100 mb-12">
          <CardContent className="p-8">
            <div className="text-center mb-8">
              <h3 className="text-3xl font-playfair font-semibold text-primary mb-3">
                Literary Analysis
              </h3>
              <p className="text-secondary text-lg">
                Enter your text or search for a published work to begin analysis
              </p>
            </div>

            <Tabs defaultValue="text" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-8">
                <TabsTrigger value="text" className="flex items-center gap-2">
                  <Edit className="h-4 w-4" />
                  Direct Text Input
                </TabsTrigger>
                <TabsTrigger value="search" className="flex items-center gap-2">
                  <Search className="h-4 w-4" />
                  Search Books/Poems
                </TabsTrigger>
              </TabsList>

              <TabsContent value="text" className="space-y-6">
                <div>
                  <Label htmlFor="sourceText" className="text-sm font-semibold text-primary mb-2">
                    Text to Analyze
                  </Label>
                  <Textarea
                    id="sourceText"
                    placeholder="Paste your text here for analysis. This could be a poem, short story excerpt, or any literary text you'd like to explore..."
                    className="h-48 font-garamond text-base leading-relaxed resize-none"
                    value={formData.sourceText}
                    onChange={(e) =>
                      setFormData({ ...formData, sourceText: e.target.value })
                    }
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title" className="text-sm font-semibold text-primary mb-2">
                      Title (Optional)
                    </Label>
                    <Input
                      id="title"
                      placeholder="Enter title of the work"
                      value={formData.title}
                      onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="author" className="text-sm font-semibold text-primary mb-2">
                      Author (Optional)
                    </Label>
                    <Input
                      id="author"
                      placeholder="Enter author name"
                      value={formData.author}
                      onChange={(e) =>
                        setFormData({ ...formData, author: e.target.value })
                      }
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="search" className="space-y-6">
                <div>
                  <Label className="text-sm font-semibold text-primary mb-2">
                    Search for a Work
                  </Label>
                  <div className="relative">
                    <Input
                      placeholder="Search for books, poems, or authors..."
                      className="pr-12"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1/2 transform -translate-y-1/2"
                    >
                      <Search className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="space-y-3 p-4 border border-gray-200 rounded-lg bg-gray-50">
                  <p className="text-sm text-secondary text-center">
                    Search functionality coming soon. For now, please use direct text input.
                  </p>
                </div>
              </TabsContent>
            </Tabs>

            <Button
              onClick={handleSubmit}
              disabled={analyzeMutation.isPending}
              className="w-full bg-primary hover:bg-gray-700 text-white py-4 mt-6 text-[20px] font-bold text-justify"
            >
              {analyzeMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-5 w-5" />
                  Analyze Literature
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Analysis Results */}
        {(currentAnalysis || analysisLoading) && (
          <div id="analysisResults" className="space-y-8">
            {analysisLoading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-accent" />
                <p className="text-secondary">Loading analysis results...</p>
              </div>
            ) : currentAnalysis ? (
              <>
                <div className="text-center mb-12">
                  <h3 className="text-3xl font-playfair font-semibold text-primary mb-3">
                    Analysis Results
                  </h3>
                  <div className="flex items-center justify-center space-x-4 text-secondary">
                    <span className="font-medium">
                      {currentAnalysis.title && currentAnalysis.author
                        ? `"${currentAnalysis.title}" by ${currentAnalysis.author}`
                        : currentAnalysis.title
                        ? `"${currentAnalysis.title}"`
                        : "Literary Analysis"}
                    </span>
                    <span className="text-gray-300">•</span>
                    <span className="text-sm">
                      {currentAnalysis.themes.length} themes identified
                    </span>
                  </div>
                </div>

                <div className="space-y-8">
                  {currentAnalysis.themes.map((theme, index) => (
                    <ThemeCard key={theme.id} theme={theme} index={index} />
                  ))}
                </div>

                <Card className="bg-gradient-to-br from-highlight to-gray-100 mt-12">
                  <CardContent className="p-8">
                    <h4 className="text-2xl font-playfair font-semibold text-primary mb-4 text-center">
                      Analysis Summary
                    </h4>
                    <p className="text-secondary text-center max-w-3xl mx-auto leading-relaxed">
                      This literary analysis has identified {currentAnalysis.themes.length} major themes
                      that work together to create the text's deeper meaning. Each theme is supported
                      by specific textual evidence and enhanced through various literary techniques,
                      demonstrating the complexity and richness of the work.
                    </p>
                  </CardContent>
                </Card>
              </>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
