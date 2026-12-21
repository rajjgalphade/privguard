"use client";

import React, { useState, useEffect } from "react";
import { UploadCloud, Search, FileText, Loader2, CheckCircle, AlertCircle, Eye, ChevronLeft, ChevronRight } from "lucide-react";
import { DocumentFindingsModal } from "./DocumentFindingsModal";
import { documentsApi } from "@/api/documents";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui/PageHeader";

export default function DocumentsPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [viewFindingsDocId, setViewFindingsDocId] = useState<string | null>(null);

  // Pagination state
  const [page, setPage] = useState(1);
  const itemsPerPage = 5;

  const { data: documents, isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: documentsApi.getDocuments,
    refetchInterval: 5000,
  });

  const uploadMutation = useMutation({
    mutationFn: documentsApi.uploadDocument,
    onSuccess: () => {
      toast.success("Document uploaded successfully.");
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: () => {
      toast.error("Failed to upload document.");
    }
  });

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      uploadMutation.mutate(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      uploadMutation.mutate(e.target.files[0]);
    }
  };

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(async () => {
      if (searchQuery) {
        setIsSearching(true);
        try {
          const results = await documentsApi.searchDocuments(searchQuery);
          setSearchResults(results);
        } catch (e) {
          console.error(e);
          toast.error("Search failed.");
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
      }
    }, 500);

    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Derived pagination
  const totalPages = documents ? Math.ceil(documents.length / itemsPerPage) : 0;
  const paginatedDocuments = documents ? documents.slice((page - 1) * itemsPerPage, page * itemsPerPage) : [];

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8">
      {viewFindingsDocId && <DocumentFindingsModal documentId={viewFindingsDocId} onClose={() => setViewFindingsDocId(null)} />}
      <PageHeader
        eyebrow="04 · Policy Vault"
        title="Policy Documents"
        description="Upload privacy notices and search indexed policy clauses across regulatory frameworks."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Uploader */}
          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${dragActive ? "border-blue-500 bg-blue-50" : "border-slate-300 bg-slate-50"} ${uploadMutation.isPending ? "opacity-50 pointer-events-none" : ""}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <UploadCloud className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-1">Drag and drop your PDF</h3>
            <p className="text-sm text-slate-500 mb-4">or click to browse from your computer</p>
            <label className="inline-flex items-center px-4 py-2 bg-white border border-slate-300 rounded-lg shadow-sm text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
              <span>Select File</span>
              <input type="file" className="hidden" accept=".pdf" onChange={handleFileChange} />
            </label>
            {uploadMutation.isPending && (
              <div className="mt-4 flex items-center justify-center text-blue-600 text-sm font-medium">
                <Loader2 className="w-4 h-4 animate-spin mr-2" /> Uploading & Processing...
              </div>
            )}
          </div>

          {/* Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50">
              <h3 className="font-semibold text-slate-900">Uploaded Documents</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600 min-w-[600px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-medium">File Name</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Date</th>
                    <th className="px-6 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {isLoading ? (
                    <tr><td colSpan={4} className="px-6 py-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-600" /></td></tr>
                  ) : paginatedDocuments.length === 0 ? (
                    <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-500">No documents found.</td></tr>
                  ) : (
                    paginatedDocuments.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50">
                        <td className="px-6 py-4 font-medium text-slate-900 flex items-center">
                          <FileText className="w-4 h-4 mr-2 text-slate-400 shrink-0" /> <span className="truncate max-w-[200px]" title={doc.name}>{doc.name}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${doc.status === 'completed' ? 'bg-green-100 text-green-700' : doc.status === 'failed' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'}`}>
                            {doc.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">{new Date(doc.created_at || "").toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-right">
                          {doc.status === "completed" && (
                            <button onClick={() => setViewFindingsDocId(doc.id)} className="text-blue-600 hover:text-blue-800 font-medium text-xs flex items-center justify-end ml-auto whitespace-nowrap">
                              <Eye className="w-3 h-3 mr-1" /> Findings
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
                <span className="text-sm text-slate-500">
                  Page {page} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-1 rounded bg-white border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="p-1 rounded bg-white border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Clause Search */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 flex flex-col h-[600px]">
          <h3 className="font-semibold text-slate-900 mb-4">Clause Search</h3>
          <div className="flex gap-2 mb-6">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="e.g., 'data retention'"
                className="w-full border border-slate-300 rounded-lg pl-3 pr-10 py-2 text-sm focus:ring-2 focus:ring-blue-600 focus:border-blue-600 outline-none"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {isSearching && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                </div>
              )}
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {searchResults.length === 0 && !isSearching && !searchQuery ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <Search className="w-8 h-8 mb-2 opacity-50" />
                <p className="text-sm">Search across indexed policy sections</p>
              </div>
            ) : searchResults.length === 0 && !isSearching && searchQuery ? (
              <div className="text-center text-slate-500 mt-10 text-sm">No results found for "{searchQuery}"</div>
            ) : (
              searchResults.map((res, i) => (
                <div key={i} className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm">
                  <p className="text-slate-700 mb-2">{res.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
