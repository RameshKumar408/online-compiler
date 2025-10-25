"use client";
import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";

// Dynamic Monaco import
const Editor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

// Recursive component for console objects
function ConsoleObject({ data }) {
  const [open, setOpen] = useState(false);
  if (typeof data !== "object" || data === null) return <span>{String(data)}</span>;
  const keys = Object.keys(data);
  return (
    <div className="ml-4">
      <span
        className="cursor-pointer text-yellow-400 select-none"
        onClick={() => setOpen(!open)}
      >
        {open ? "▼" : "▶"} {Array.isArray(data) ? "Array" : "Object"}
      </span>
      {open &&
        keys.map((key) => (
          <div key={key} className="ml-4">
            <span className="text-green-300 font-medium">{key}: </span>
            <ConsoleObject data={data[key]} />
          </div>
        ))}
    </div>
  );
}

export default function Home() {
  const [activeTab, setActiveTab] = useState("js");
  const [html, setHtml] = useState("<h1>Hello, Playground!</h1>");
  const [css, setCss] = useState(
    "body { font-family: system-ui, sans-serif; background:#111; color:#fff; }\nh1 { color: #0f0; text-align:center; }"
  );
  const [js, setJs] = useState(`console.log("JS running!");
`);
  const [consoleOutput, setConsoleOutput] = useState([]);
  const [iframeContent, setIframeContent] = useState("");
  const [runId, setRunId] = useState(0);
  const jsEditorRef = useRef(null);

  const runCode = () => {
    const safeJs = js.replace(/<\/script>/g, "<\\/script>");
    const fullCode = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>${css}</style>
      </head>
      <body>
        ${html}
        <script>
          (function() {
            const log = [];
            const codeLines = ${JSON.stringify(js.split("\n"))};
            const customConsole = {
              log: (...args) => log.push({ type: 'log', value: args[0] }),
              error: (...args) => log.push({ type: 'error', value: args[0] }),
              warn: (...args) => log.push({ type: 'warn', value: args[0] }),
            };
            try {
              const console = customConsole;
              ${safeJs}
            } catch (e) {
              customConsole.error(e.message);
            }
            window.parent.postMessage({ type: 'output', log }, '*');
          })();
        </script>
      </body>
      </html>
    `;
    setIframeContent(fullCode);
    setRunId((p) => p + 1);
  };

  useEffect(() => {
    const handler = (e) => {
      if (e.data?.type === "output") setConsoleOutput(e.data.log);
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  const clearConsole = () => setConsoleOutput([]);

  const handleEditorMount = (editor, monaco) => {
    jsEditorRef.current = editor;

    // ✅ Custom Theme
    monaco.editor.defineTheme("vibrant-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "keyword", foreground: "c792ea" },
        { token: "variable", foreground: "80cbc4" }, // variable names
        { token: "identifier", foreground: "80cbc4" },
        { token: "string", foreground: "c3e88d" },
        { token: "number", foreground: "f78c6c" },
        { token: "type", foreground: "82aaff" },
        { token: "function", foreground: "ffcb6b" },
        { token: "delimiter", foreground: "ffffff" },
        { token: "comment", foreground: "5c6370" },
      ],
      colors: {
        "editor.background": "#1e1e1e",
        "editor.foreground": "#ffffff",
        "editorLineNumber.foreground": "#555",
        "editorCursor.foreground": "#00ff9c",
        "editor.selectionBackground": "#264f78",
      },
    });

    monaco.editor.setTheme("vibrant-dark");

    // Ctrl+L to log selected text
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyL, () => {
      const selection = editor.getSelection();
      const selectedText = editor.getModel().getValueInRange(selection);
      if (!selectedText.trim()) return;
      const insertLine = selection.endLineNumber + 1;
      const model = editor.getModel();
      const currentLine = model.getLineContent(selection.endLineNumber);
      const indent = currentLine.match(/^\s*/)?.[0] || "";
      const logLine = `\n${indent}console.log(${selectedText});`;
      editor.executeEdits(null, [
        {
          range: new monaco.Range(insertLine, 1, insertLine, 1),
          text: logLine,
          forceMoveMarkers: true,
        },
      ]);
    });
  };

  const tabs = [
    { id: "html", label: "HTML", lang: "html", value: html, setter: setHtml },
    { id: "css", label: "CSS", lang: "css", value: css, setter: setCss },
    { id: "js", label: "JavaScript", lang: "javascript", value: js, setter: setJs },
  ];

  return (
    <main className="flex flex-col h-screen bg-gray-900 text-white font-sans">
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b border-gray-700 bg-gray-800">
        <h1 className="text-2xl font-bold text-green-400">🌐 JS Playground</h1>
        <div className="space-x-2">
          <button
            onClick={runCode}
            className="bg-green-600 hover:bg-green-500 px-4 py-2 rounded-lg"
          >
            Run ▶
          </button>
          <button
            onClick={clearConsole}
            className="bg-red-600 hover:bg-red-500 px-4 py-2 rounded-lg"
          >
            Clear Console
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-700 bg-gray-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2 ${activeTab === tab.id
              ? "bg-gray-900 text-green-400 border-b-4 border-green-400"
              : "text-gray-400 hover:text-white"
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Editor */}
        <div className="w-1/2 border-r border-gray-700">
          {tabs.map(
            (tab) =>
              activeTab === tab.id && (
                <Editor
                  key={tab.id}
                  height="100%"
                  language={tab.lang}
                  theme="vibrant-dark"
                  value={tab.value}
                  onChange={(v) => tab.setter(v || "")}
                  onMount={tab.id === "js" ? handleEditorMount : undefined}
                />
              )
          )}
        </div>

        {/* Preview + Console */}
        <div className="w-1/2 flex flex-col">
          {/* Preview */}
          <div className="h-1/2 border-b border-gray-700">
            <iframe
              key={runId}
              sandbox="allow-scripts"
              srcDoc={iframeContent}
              className="w-full h-full border-0"
              title="preview"
            />
          </div>

          {/* Console */}
          <div className="h-1/2 p-4 bg-black text-green-400 overflow-auto">
            <h2 className="font-semibold text-lg mb-3 border-b border-green-500 pb-1">
              Console Output
            </h2>
            {consoleOutput.length === 0 ? (
              <div className="text-gray-500">Logs will appear here...</div>
            ) : (
              consoleOutput.map((log, i) => (
                <div
                  key={i}
                  className={`mb-2 p-2 rounded-md ${log.type === "log"
                    ? "bg-gray-800"
                    : log.type === "error"
                      ? "bg-red-900"
                      : "bg-yellow-900"
                    }`}
                >
                  {typeof log.value === "object" ? (
                    <ConsoleObject data={log.value} />
                  ) : (
                    <span>{String(log.value)}</span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
