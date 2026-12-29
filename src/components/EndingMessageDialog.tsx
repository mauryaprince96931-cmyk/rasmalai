import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";

interface Ending {
  id: string;
  title: string;
  subtitle: string;
}

interface EndingMessageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ending: { title: string; subtitle: string };
  setEnding: (ending: { title: string; subtitle: string }) => void;
  endings: Ending[];
  setEndings: (endings: Ending[]) => void;
}

export const EndingMessageDialog: React.FC<EndingMessageDialogProps> = ({
  open,
  onOpenChange,
  ending,
  setEnding,
  endings,
  setEndings,
}) => {
  const [localEnding, setLocalEnding] = useState(ending);
  const [localEndings, setLocalEndings] = useState(endings);

  useEffect(() => {
    if (open) {
      setLocalEnding(ending);
      setLocalEndings(endings);
    }
  }, [open, ending, endings]);

  const addEnding = () => {
    const newEnding: Ending = {
      id: `end-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      title: "Another happy ending 🌸",
      subtitle: "You unlocked a custom ending."
    };
    setLocalEndings([...localEndings, newEnding]);
  };

  const updateEnding = (id: string, updates: Partial<Ending>) => {
    setLocalEndings(localEndings.map(e => e.id === id ? { ...e, ...updates } : e));
  };

  const deleteEnding = (id: string) => {
    setLocalEndings(localEndings.filter(e => e.id !== id));
  };

  const handleSave = () => {
    setEnding(localEnding);
    setEndings(localEndings);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="sm:max-w-[550px] rounded-[28px] sm:rounded-[32px] border-none bg-white p-5 sm:p-8 shadow-soft max-h-[85dvh] overflow-y-auto overscroll-contain custom-scrollbar"
        style={{ willChange: 'transform, opacity' }}
      >
        <DialogTitle className="text-2xl font-heading font-extrabold text-[#5A3E3B]">Endings manager 💖</DialogTitle>
        <div className="space-y-8 pt-6">
          
          <div className="space-y-4 bg-primary/5 p-5 rounded-2xl border border-primary/20">
            <h3 className="font-bold text-lg text-[#b83254] tracking-tight">Default ending</h3>
            <p className="text-xs text-muted-foreground font-semibold">Shown when an option ends the sequence without a specific ending.</p>
            <div className="space-y-3">
              <div>
                <Label htmlFor="ending-title" className="text-xs font-semibold text-text-dark/70">Title</Label>
                <Input 
                  id="ending-title"
                  value={localEnding.title}
                  onChange={(e) => setLocalEnding({ ...localEnding, title: e.target.value })}
                  className="stitched-input text-md font-bold mt-1"
                />
              </div>
              <div>
                <Label htmlFor="ending-subtitle" className="text-xs font-semibold text-text-dark/70">Subtitle</Label>
                <Textarea 
                  id="ending-subtitle"
                  value={localEnding.subtitle}
                  onChange={(e) => setLocalEnding({ ...localEnding, subtitle: e.target.value })}
                  className="stitched-input text-sm mt-1"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-accent tracking-tight">Custom endings</h3>
               <Button onClick={addEnding} size="sm" className="h-8 text-xs font-bold bg-premium-gradient rounded-full">
                <Plus className="w-3 h-3 mr-1" aria-hidden="true" /> Add ending
               </Button>
            </div>
            
            <div className="space-y-4">
              {localEndings.length === 0 && (
                <div className="text-center py-6 border-2 border-dashed border-secondary rounded-2xl bg-secondary/10 text-muted-foreground text-sm font-semibold">
                  No custom endings yet.
                </div>
              )}
              {localEndings.map((e, index) => (
                <div key={e.id} className="relative bg-white border border-secondary/50 rounded-2xl p-4 shadow-sm group hover:border-accent/30 transition-colors">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    aria-label={`Delete ending ${index + 1}`}
                    onClick={() => deleteEnding(e.id)}
                    className="absolute top-2 right-2 w-7 h-7 text-muted-foreground hover:text-accent hover:bg-accent/10 rounded-full"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                  <div className="space-y-3 pr-8">
                     <div>
                      <Label className="text-[10px] uppercase tracking-widest text-text-dark/60 font-bold">Title (Ending #{index + 1})</Label>
                      <Input 
                        value={e.title}
                        onChange={(ev) => updateEnding(e.id, { title: ev.target.value })}
                        className="h-8 text-sm font-bold border-secondary/30 bg-secondary/5 mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-[10px] uppercase tracking-widest text-text-dark/60 font-bold">Subtitle</Label>
                      <Input 
                        value={e.subtitle}
                        onChange={(ev) => updateEnding(e.id, { subtitle: ev.target.value })}
                        className="h-8 text-xs border-secondary/30 bg-secondary/5 mt-1"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Button 
            onClick={handleSave} 
            className="w-full pill-button bg-premium-gradient font-bold h-12"
          >
            Save & Close ✨
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
