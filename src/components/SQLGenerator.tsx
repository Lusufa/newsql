import React, { useState, useEffect } from "react";
import { generateSQL } from "@/src/lib/gemini";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Loader2,
  Database,
  History,
  Upload,
  Table as TableIcon,
  Code2,
  Trash2,
  FileText,
  ChevronRight,
  Menu,
  X,
  Copy,
  Check
} from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import Papa from "papaparse";
import { ThemeToggle } from "@/src/components/theme-toggle";

interface QueryResult {
  sql: string;
  explanation: string;
  mockData: any[];
  timestamp: number;
}

interface SchemaFile {
  id: string;
  name: string;
  content: string;
  timestamp: number;
}

export default function SQLGenerator() {
  const [prompt, setPrompt] = useState("");
  const [schema, setSchema] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [schemaHistory, setSchemaHistory] = useState<SchemaFile[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [schemaTab, setSchemaTab] = useState("schema");
  const [resultTab, setResultTab] = useState("table");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("sqlgenius_schema_history");
    if (saved) {
      try {
        setSchemaHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }
  }, []);

  // Save history to localStorage
  useEffect(() => {
    localStorage.setItem("sqlgenius_schema_history", JSON.stringify(schemaHistory));
  }, [schemaHistory]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      let schemaStr = content;

      if (file.name.endsWith('.csv')) {
        Papa.parse(content, {
          header: true,
          complete: (results) => {
            const columns = results.meta.fields || [];
            const tableName = file.name.replace('.csv', '').replace(/[^a-zA-Z0-9]/g, '_');
            schemaStr = `Table: ${tableName} (${columns.join(', ')})`;
            addToFileHistory(file.name, schemaStr);
          }
        });
      } else if (file.name.endsWith('.json')) {
        try {
          const json = JSON.parse(content);
          const data = Array.isArray(json) ? json[0] : json;
          const columns = Object.keys(data);
          const tableName = file.name.replace('.json', '').replace(/[^a-zA-Z0-9]/g, '_');
          schemaStr = `Table: ${tableName} (${columns.join(', ')})`;
          addToFileHistory(file.name, schemaStr);
        } catch (err) {
          toast.error("Invalid JSON file");
        }
      } else {
        addToFileHistory(file.name, schemaStr);
      }
    };
    reader.readAsText(file);
  };

  const addToFileHistory = (name: string, content: string) => {
    const newFile: SchemaFile = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      content,
      timestamp: Date.now()
    };
    setSchemaHistory(prev => [newFile, ...prev]);
    setSchema(content);
    setSelectedFileId(newFile.id);
    setSchemaTab("schema");
    toast.success(`Imported ${name}`);
  };

  const deleteFile = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSchemaHistory(prev => prev.filter(f => f.id !== id));
    if (selectedFileId === id) {
      setSelectedFileId(null);
      setSchema("");
    }
    toast.info("File removed from history");
  };

  const selectFile = (file: SchemaFile) => {
    setSchema(file.content);
    setSelectedFileId(file.id);
    setSchemaTab("schema");
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a natural language prompt.");
      return;
    }

    setLoading(true);
    setResult(null); // Clear previous result to show loader in result card
    try {
      const data = await generateSQL(prompt, schema);
      setResult({ ...data, timestamp: Date.now() });
      setResultTab("table");
      toast.success("SQL generated successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result?.sql) return;
    navigator.clipboard.writeText(result.sql);
    setIsCopied(true);
    toast.success("Query copied to clipboard!");
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-[280px] bg-sidebar border-r flex flex-col transform transition-all duration-300 ease-in-out md:relative md:translate-x-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        } ${isSidebarCollapsed ? "md:-ml-[280px]" : "md:ml-0"
        }`}>
        {/* Desktop Sidebar Toggle */}
        <Button
          variant="outline"
          size="icon"
          className={`hidden md:flex absolute top-6 h-8 w-8 rounded-full bg-background z-50 border shadow-sm transition-all duration-300 hover:bg-muted ${isSidebarCollapsed ? "-right-8" : "-right-4"
            }`}
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        >
          <ChevronRight className={`w-4 h-4 transition-transform duration-300 ${isSidebarCollapsed ? "" : "rotate-180"}`} />
        </Button>

        <div className="p-4 md:p-6 border-b flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-muted-foreground" />
            <h2 className="font-bold text-lg text-foreground">Schema History</h2>
          </div>
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setIsSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {schemaHistory.map((file) => (
            <div
              key={file.id}
              onClick={() => {
                selectFile(file);
                setIsSidebarOpen(false);
              }}
              className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all ${selectedFileId === file.id
                ? "bg-sidebar-accent shadow-sm"
                : "hover:bg-muted/50"
                }`}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <FileText className={`w-5 h-5 flex-shrink-0 ${selectedFileId === file.id ? "text-primary" : "text-muted-foreground"}`} />
                <span className="text-sm font-medium truncate text-foreground">{file.name}</span>
              </div>
              <button
                onClick={(e) => deleteFile(e, file.id)}
                className="md:opacity-0 group-hover:opacity-100 p-1 hover:text-red-600 transition-opacity"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {schemaHistory.length === 0 && (
            <div className="text-center py-10 text-slate-400 text-sm italic">
              No imported files yet
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden bg-background w-full">
        {/* Header */}
        <header className="p-4 md:p-6 flex items-center justify-between border-b border-border/50 bg-card/10 backdrop-blur-sm sticky top-0 z-10 w-full">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" className="md:hidden" onClick={() => setIsSidebarOpen(true)}>
              <Menu className="w-5 h-5" />
            </Button>
            <div className="p-2 bg-primary/10 rounded-lg hidden md:block">
              <Database className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-foreground">SQL Genius</h1>
          </div>
          <ThemeToggle />
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8 w-full">
          {/* Left Column: Step 1 and Step 2 */}
          <div className="space-y-6 md:space-y-8 min-w-0">
            {/* Step 1: Schema */}
            <section>
              <Card className="bg-muted/40 border-border shadow-sm">
                <CardContent className="p-4 md:p-6 space-y-4">
                  <h2 className="text-xl font-bold text-foreground mb-4">1. Provide Database Schema</h2>
                  <Tabs value={schemaTab} onValueChange={setSchemaTab} className="w-full flex-col">
                    <TabsList className="grid w-full grid-cols-2 bg-slate-200/50 dark:bg-muted p-1 mb-4 rounded-lg">
                      <TabsTrigger value="schema" className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md">Schema</TabsTrigger>
                      <TabsTrigger value="import" className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md">Import File</TabsTrigger>
                    </TabsList>
                    <TabsContent value="schema" className="mt-4">
                      <Textarea
                        placeholder="CREATE TABLE users (id INT PRIMARY KEY, name VARCHAR(255), email VARCHAR(255));"
                        className="h-[250px] bg-background border-input font-mono text-sm resize-none overflow-y-auto"
                        value={schema}
                        onChange={(e) => setSchema(e.target.value)}
                      />
                    </TabsContent>
                    <TabsContent value="import" className="mt-4">
                      <div className="border-2 border-dashed border-border rounded-lg p-10 flex flex-col items-center justify-center bg-background">
                        <Upload className="w-10 h-10 text-muted-foreground/30 mb-4" />
                        <Label
                          htmlFor="main-file-upload"
                          className="cursor-pointer bg-muted hover:bg-accent px-4 py-2 rounded-md text-sm font-medium transition-colors"
                        >
                          Choose File
                        </Label>
                        <input
                          id="main-file-upload"
                          type="file"
                          className="hidden"
                          onChange={handleFileUpload}
                        />
                        <p className="mt-2 text-xs text-muted-foreground">CSV, JSON, SQL, or TXT</p>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </section>

            {/* Step 2: Query */}
            <section className="space-y-4">
              <h2 className="text-xl font-bold text-foreground">2. Write Your Query in Plain English</h2>
              <Card className="bg-card border-border shadow-none h-fit">
                <CardContent className="p-4 space-y-4">
                  <Textarea
                    placeholder="Show me all users with a gmail address"
                    className="min-h-[120px] bg-background border-input resize-none"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                  />
                  <Button
                    onClick={handleGenerate}
                    disabled={loading}
                    className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-lg rounded-lg transition-all active:scale-[0.98]"
                  >
                    Run
                  </Button>
                </CardContent>
              </Card>
            </section>
          </div>

          {/* Right Column: Step 3: Result */}
          <section className="space-y-4 h-full flex flex-col min-w-0">
            <h2 className="text-xl font-bold text-foreground">3. Generated Result</h2>
            <Card className="bg-card border-border shadow-none flex-1 min-h-[500px]">
              <CardContent className="p-4 md:p-6 h-full flex flex-col">
                <AnimatePresence mode="wait">
                  {loading ? (
                    <motion.div
                      key="loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="h-full flex flex-col items-center justify-center text-center text-muted-foreground py-20"
                    >
                      <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
                      <p className="text-sm font-medium">Generating SQL...</p>
                    </motion.div>
                  ) : result ? (
                    <motion.div
                      key="result"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-4"
                    >
                      <Tabs value={resultTab} onValueChange={setResultTab} className="w-full flex-col">
                        <TabsList className="bg-muted p-1 mb-4">
                          <TabsTrigger value="code" className="gap-2 data-[state=active]:bg-background">
                            <Code2 className="w-4 h-4" />
                            SQL
                          </TabsTrigger>
                          <TabsTrigger value="table" className="gap-2 data-[state=active]:bg-background">
                            <TableIcon className="w-4 h-4" />
                            Preview
                          </TabsTrigger>
                        </TabsList>

                        <TabsContent value="code" className="mt-0">
                          <div className="rounded-lg overflow-hidden border border-border relative group">
                            <Button
                              size="icon"
                              variant="secondary"
                              className="absolute top-2 right-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity bg-white/10 hover:bg-white/20 backdrop-blur-sm z-10"
                              onClick={handleCopy}
                              title="Copy to clipboard"
                            >
                              {isCopied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-slate-300" />}
                            </Button>
                            <SyntaxHighlighter
                              language="sql"
                              style={vscDarkPlus}
                              customStyle={{
                                margin: 0,
                                padding: "1rem",
                                fontSize: "0.85rem",
                                backgroundColor: "#1e1e1e",
                              }}
                            >
                              {result.sql}
                            </SyntaxHighlighter>
                          </div>
                        </TabsContent>

                        <TabsContent value="table" className="mt-0">
                          <div className="rounded-lg border border-border bg-background overflow-auto max-h-[300px]">
                            <table className="w-full text-xs text-left">
                              <thead className="bg-muted border-b sticky top-0 z-10">
                                <tr>
                                  {result.mockData.length > 0 && Object.keys(result.mockData[0]).map((header) => (
                                    <th key={header} className="px-3 py-2 font-semibold text-foreground uppercase tracking-wider bg-muted">
                                      {header}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {result.mockData.map((row, i) => (
                                  <tr key={i}>
                                    {Object.values(row).map((val: any, j) => (
                                      <td key={j} className="px-3 py-2 text-muted-foreground">
                                        {String(val)}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </TabsContent>
                      </Tabs>

                      <div className="p-4 bg-background rounded-lg border border-border max-h-[150px] overflow-y-auto">
                        <h4 className="font-bold text-sm text-foreground mb-1">Explanation</h4>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {result.explanation}
                        </p>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground py-20">
                      <p className="max-w-[250px]">Your generated query and results will appear here.</p>
                    </div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </section>
        </div>

        {/* Footer */}
        <footer className="py-3 text-center text-sm text-muted-foreground border-t border-border/50 bg-card/10 backdrop-blur-sm mt-auto z-10">
          Built by प्यार से <a href="https://rtportfolio-eta.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-semibold transition-colors">RT</a>
        </footer>
      </main>
    </div>
  );
}
