"use client";

import { useState } from "react";

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

function LoaderIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function CollectionIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
    </svg>
  );
}

interface CollectionSelectorProps {
  currentCollectionId: string | null;
  currentCollectionTitle: string | null;
  activeCollections: Array<{
    id: string;
    title: string;
    description: string | null;
    cover_image_url: string | null;
    is_displayed: boolean;
  }>;
  onCollectionChange: (collectionId: string, title: string) => void;
  isLoading?: boolean;
}

const BOTTOM_STYLE = { bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" };

export function CollectionSelector({
  currentCollectionId,
  currentCollectionTitle,
  activeCollections,
  onCollectionChange,
  isLoading = false,
}: CollectionSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  // If no collections available, show warning
  if (activeCollections.length === 0) {
    return (
      <div className="absolute bottom-4 left-4 z-[100]" style={BOTTOM_STYLE}>
        <div className="bg-yellow-50/95 backdrop-blur-sm px-4 py-1.5 rounded-full shadow-lg border border-yellow-200">
          <p className="text-sm font-medium text-yellow-700">
            表示するコレクションが設定されていません
          </p>
        </div>
      </div>
    );
  }

  const title = currentCollectionTitle ?? activeCollections[0]?.title ?? "コレクションを選択";
  const canSelect = activeCollections.length > 1;

  // If only one collection, show static banner (no dropdown)
  if (!canSelect) {
    return (
      <div className="absolute bottom-4 left-4 z-[100]" style={BOTTOM_STYLE}>
        {/* Mobile: icon-only static banner */}
        <div className="sm:hidden flex items-center justify-center w-10 h-10 rounded-full shadow-lg bg-gradient-to-r from-[#2d5a4c] to-teal-700">
          <CollectionIcon className="w-5 h-5 text-white" />
        </div>
        {/* Desktop: full pill */}
        <div className="hidden sm:block bg-gradient-to-r from-[#2d5a4c] to-teal-700 px-4 py-2 rounded-full shadow-lg text-center">
          <p className="text-[10px] font-medium text-white/80">現在の特集</p>
          <p className="text-sm font-bold text-white leading-tight">{title}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Trigger button - bottom-left */}
      <div className="absolute bottom-4 left-4 z-[100]" style={BOTTOM_STYLE}>
        {/* Mobile: icon button */}
        <button
          onClick={() => setIsOpen(true)}
          disabled={isLoading}
          className="sm:hidden flex items-center justify-center w-10 h-10 rounded-full shadow-lg bg-gradient-to-r from-[#2d5a4c] to-teal-700 hover:shadow-xl transition-shadow disabled:opacity-75"
          title={title}
          aria-label="特集を選択"
        >
          {isLoading ? (
            <LoaderIcon className="w-5 h-5 text-white animate-spin" />
          ) : (
            <CollectionIcon className="w-5 h-5 text-white" />
          )}
        </button>

        {/* Desktop: pill button with title */}
        <button
          onClick={() => setIsOpen(true)}
          disabled={isLoading}
          className="hidden sm:block bg-gradient-to-r from-[#2d5a4c] to-teal-700 px-4 py-2 rounded-full shadow-lg text-center cursor-pointer hover:shadow-xl transition-shadow disabled:opacity-75"
        >
          <p className="text-[10px] font-medium text-white/80">現在の特集</p>
          <div className="flex items-center justify-center gap-1">
            <p className="text-sm font-bold text-white leading-tight">{title}</p>
            {isLoading && <LoaderIcon className="w-4 h-4 text-white animate-spin" />}
          </div>
        </button>
      </div>

      {/* Overlay - card selection */}
      {isOpen && (
        <div className="absolute inset-0 z-[200]">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />

          {/* Overlay Content */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="h-full pt-16 pb-24 px-4">
              <div
                className="max-w-4xl mx-auto backdrop-blur-lg rounded-2xl shadow-2xl p-6 pointer-events-auto animate-in fade-in slide-in-from-bottom-4 duration-300 max-md:max-h-[calc(100dvh-9rem)] max-md:flex max-md:flex-col max-md:overflow-hidden"
                style={{ backgroundColor: "#2d5a4c" }}
              >
                {/* Header */}
                <div className="mb-6 flex items-center justify-between shrink-0">
                  <div>
                    <h2 className="text-2xl font-bold text-white">特集を選択</h2>
                    <p className="text-sm text-white/80 mt-1">
                      {activeCollections.length}件の特集があります
                    </p>
                  </div>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 bg-white text-[#2d5a4c] rounded-full hover:bg-gray-50 transition-colors text-sm font-medium shadow-lg"
                  >
                    <CloseIcon className="w-4 h-4" />
                    閉じる
                  </button>
                </div>

                {/* Collection Cards */}
                <div className="flex flex-col gap-4 sm:grid sm:grid-cols-2 max-md:overflow-y-auto max-md:flex-1 max-md:min-h-0">
                  {activeCollections.map((collection) => {
                    const isSelected = collection.id === currentCollectionId;
                    return (
                      <button
                        key={collection.id}
                        onClick={() => {
                          onCollectionChange(collection.id, collection.title);
                          setIsOpen(false);
                        }}
                        className={`w-full shrink-0 rounded-xl text-left overflow-hidden transition-all ${
                          isSelected
                            ? "bg-white shadow-lg ring-2 ring-white"
                            : "bg-white/20 hover:bg-white/30"
                        }`}
                      >
                        {/* Cover Image */}
                        <div className="relative h-32 bg-gray-100">
                          {collection.cover_image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element -- 管理者が任意のURLを入力するためnext/imageのremotePatterns許可リストに収まらない
                            <img
                              src={collection.cover_image_url}
                              alt={collection.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className={`w-full h-full flex items-center justify-center ${
                              isSelected ? "bg-emerald-50" : "bg-white/10"
                            }`}>
                              <span className={`text-sm ${isSelected ? "text-emerald-400" : "text-white/40"}`}>
                                No Image
                              </span>
                            </div>
                          )}
                          {isSelected && (
                            <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#2d5a4c] flex items-center justify-center shadow">
                              <CheckIcon className="w-4 h-4 text-white" />
                            </div>
                          )}
                          {collection.is_displayed && (
                            <span className={`absolute top-2 left-2 px-2 py-0.5 text-xs font-medium rounded ${
                              isSelected
                                ? "bg-[#2d5a4c] text-white"
                                : "bg-white/30 text-white"
                            }`}>
                              デフォルト
                            </span>
                          )}
                        </div>

                        {/* Content */}
                        <div className="p-4">
                          <h3 className={`font-bold line-clamp-1 ${
                            isSelected ? "text-[#2d5a4c]" : "text-white"
                          }`}>
                            {collection.title}
                          </h3>
                          {collection.description && (
                            <p className={`text-sm mt-1 line-clamp-2 ${
                              isSelected ? "text-gray-600" : "text-white/70"
                            }`}>
                              {collection.description}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
