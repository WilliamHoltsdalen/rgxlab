"use client";

import { useMemo, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@radix-ui/react-popover";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Search, FileText } from "lucide-react";

// Pre-defined test strings organized by category
const TEST_STRINGS = {
  "Email & URLs": [
    "user@example.com",
    "john.doe@company.org",
    "test+tag@gmail.com",
    "https://www.example.com",
    "http://localhost:3000",
    "ftp://files.example.org",
    "mailto:contact@site.com"
  ],
  "Phone Numbers": [
    "+1 (555) 123-4567",
    "555-123-4567",
    "(555) 123-4567",
    "+44 20 7946 0958",
    "555.123.4567",
    "555 123 4567"
  ],
  "Credit Cards": [
    "1234 5678 9012 3456",
    "1234-5678-9012-3456",
    "1234567890123456",
    "4111 1111 1111 1111",
    "5555 5555 5555 4444"
  ],
  "Dates & Times": [
    "2024-01-15",
    "01/15/2024",
    "15-01-2024",
    "2024/01/15",
    "15.01.2024",
    "2024-01-15T10:30:00Z"
  ],
  "IP Addresses": [
    "192.168.1.1",
    "10.0.0.1",
    "172.16.0.1",
    "127.0.0.1",
    "8.8.8.8",
    "2001:0db8:85a3:0000:0000:8a2e:0370:7334"
  ],
  "Common Patterns": [
    "Hello World!",
    "ABC123",
    "user_123",
    "test@123",
    "password123",
    "123-45-6789",
    "A1B2C3D4"
  ]
};

export default function LiveTester({ regex, sample, setSample }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const re = useMemo(() => {
    try {
      const flags = regex.flags?.replace(/[^gimsuy]/g, "") ?? "";
      return new RegExp(regex.body || "", flags);
    } catch {
      return null;
    }
  }, [regex]);

  const result = useMemo(() => {
    if (!re) return { ok: false, matches: [] };
    if (!sample) return { ok: true, matches: [] };
    // Ensure global regex for matchAll scanning, but keep displayed flags unchanged
    const scan = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    const matches = Array.from(sample.matchAll(scan)).map((m) => ({ index: m.index ?? 0, text: m[0] }));
    return { ok: true, matches };
  }, [re, sample]);

  // Filter test strings based on search query and category
  const filteredStrings = useMemo(() => {
    let strings = [];
    
    if (selectedCategory === "All") {
      Object.values(TEST_STRINGS).forEach(categoryStrings => {
        strings.push(...categoryStrings);
      });
    } else {
      strings = TEST_STRINGS[selectedCategory] || [];
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      strings = strings.filter(str => {
        // Check if the string itself matches the query
        if (str.toLowerCase().includes(query)) return true;
        
        // Check if any category name matches the query
        const matchingCategory = Object.keys(TEST_STRINGS).find(category => 
          category.toLowerCase().includes(query)
        );
        
        // If we found a matching category, include strings from that category
        if (matchingCategory) {
          return TEST_STRINGS[matchingCategory].includes(str);
        }
        
        return false;
      });
    }
    
    return strings;
  }, [searchQuery, selectedCategory]);



  const categories = ["All", ...Object.keys(TEST_STRINGS)];

  return (
    <section className="rounded-lg border border-border bg-card/60 backdrop-blur p-4 flex flex-col gap-3">
      <h2 className="font-medium">Live tester</h2>
      
      {/* Test String Dropdown */}
      <div className="flex items-center gap-2">
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <motion.button
              type="button"
              className="flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-md bg-transparent hover:bg-accent/50 transition-colors"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <FileText size={16} />
              <span>Test Strings</span>
              <ChevronDown size={16} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </motion.button>
          </PopoverTrigger>
          
          <PopoverContent 
            className="w-96 p-0 bg-card border border-border rounded-lg shadow-lg z-50"
            sideOffset={5}
            align="start"
          >
            <div className="p-3 border-b border-border">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search test strings..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 text-sm bg-transparent border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            
            <div className="p-0">
              {/* Category Navigation */}
              <div className="flex border-b border-border overflow-x-auto" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`whitespace-nowrap px-3 py-2 text-xs font-medium transition-all duration-200 ${
                      selectedCategory === category
                        ? 'text-blue-600 border-b-2 border-blue-500 bg-blue-50/50 dark:bg-blue-950/20'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
              <style jsx>{`
                .overflow-x-auto::-webkit-scrollbar {
                  display: none;
                }
              `}</style>
              
              {/* Test Strings List */}
              <div className="max-h-64 overflow-y-auto">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedCategory}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                    className="p-3"
                  >
                    {filteredStrings.length > 0 ? (
                      <div className="space-y-1">
                        {filteredStrings.map((testString, index) => (
                          <motion.div
                            key={`${testString}-${index}`}
                            className="w-full text-left px-3 py-2.5 text-sm rounded-md hover:bg-accent/50 transition-colors group"
                            initial={{ opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            transition={{ duration: 0.1, delay: index * 0.02 }}
                          >
                            <div className="flex items-center justify-between">
                              <span className="truncate">{testString}</span>
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSample(prev => prev ? `${prev}\n${testString}` : testString);
                                    setIsOpen(false);
                                    setSearchQuery("");
                                  }}
                                  className="px-2 py-1 text-xs border-1 border-blue-500 text-blue-600 rounded transition-colors hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-400"
                                  title="Add to current text"
                                >
                                  Add
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSample(testString);
                                    setIsOpen(false);
                                    setSearchQuery("");
                                  }}
                                  className="px-2 py-1 text-xs bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
                                  title="Replace current text"
                                >
                                  Replace
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center py-8 text-muted-foreground"
                      >
                        <Search size={24} className="mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No test strings found</p>
                        <p className="text-xs opacity-70">Try adjusting your search or category</p>
                      </motion.div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </PopoverContent>
        </Popover>
        
        <span className="text-xs text-muted-foreground">
          {Object.values(TEST_STRINGS).flat().length} total
        </span>
      </div>

      <textarea
        className="min-h-[120px] rounded-md border border-border bg-transparent px-3 py-2 text-sm"
        value={sample}
        onChange={(e) => setSample(e.target.value)}
        placeholder="Enter text to test against your regex pattern, or use the dropdown above for sample data..."
      />
      
      <div className="text-sm">
        <div className="opacity-70 mb-1">Matches</div>
        {result.ok ? (
          <div className="flex flex-wrap gap-2">
            {result.matches.length === 0 ? <span className="opacity-60">No matches</span> :
              result.matches.map((m, i) => (
                <span key={`${m.index}-${i}`} className="rounded-full bg-green-100 text-green-900 dark:bg-green-900/30 dark:text-green-200 px-2 py-0.5 text-xs border border-green-300/40 dark:border-green-700/40">
                  {m.text}
                </span>
              ))
            }
          </div>
        ) : (
          <div className="text-red-600">Invalid regex</div>
        )}
      </div>
    </section>
  );
}


