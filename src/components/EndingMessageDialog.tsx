import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Play, Sparkles } from "lucide-react";
import { EndingAnimationOverlay } from './EndingAnimationOverlay';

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
  endingAnimation?: { enabled: boolean; type: string };
  setEndingAnimation: (anim: { enabled: boolean; type: string }) => void;
}

const ANIMATION_OPTIONS = [
  { value: 'confetti', label: '🎉 Confetti Burst' },
  { value: 'balloons', label: '🎈 Floating Balloons' },
  { value: 'sparkles', label: '✨ Magical Sparkles' },
  { value: 'fireworks', label: '🎆 Birthday Fireworks' },
  { value: 'gift', label: '🎁 Gift Reveal Animation' },
  { value: 'cake', label: '🎂 Birthday Cake Animation' },
];

export const EndingMessageDialog: React.FC<EndingMessageDialogProps> = ({
  open,
  onOpenChange,
  ending,
  setEnding,
  endings,
  setEndings,
  endingAnimation,
  setEndingAnimation,
}) => {
  const [localEnding, setLocalEnding] = useState(ending);
  const [localEndings, setLocalEndings] = useState(endings);
  const [localAnim, setLocalAnim] = useState(endingAnimation ?? { enabled: false, type: 'confetti' });
  const [previewActive, setPreviewActive] = useState(false);

  useEffect(() => {
    if (open) {
      setLocalEnding(ending);
      setLocalEndings(endings);
      setLocalAnim(endingAnimation ?? { enabled: false, type: 'confetti' });
    }
  }, [open, ending, endings, endingAnimation]);

  const addEnding = () => {
    const newEnding: Ending = {
      id: `end-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      title: "Another Happy Ending 🌸",
      subtitle: "You unlocked a special sequence!"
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
    setEndingAnimation(localAnim);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent 
          className="sm:max-w-[580px] rounded-[32px] border-none bg-white p-8 shadow-soft max-h-[85vh] overflow-y-auto custom-scrollbar"
          style={{ willChange: 'transform, opacity' }}
        >
          <DialogTitle className="text-2xl font-heading font-extrabold text-[#5A3E3B]">Endings & Celebration Manager 💖</DialogTitle>
          <div className="space-y-8 pt-6">
            
            {/* Ending Animation Selector Section */}
            <div className="space-y-4 bg-secondary/10 p-5 rounded-2xl border border-secondary/30">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h3 className="font-bold text-lg text-primary tracking-tight flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-primary" /> Celebration Animation
                  </h3>
                  <p className="text-xs text-muted-foreground font-semibold">Plays automatically after the final correct answer before showing the ending.</p>
                </div>
                <Switch 
                  checked={localAnim.enabled}
                  onCheckedChange={(checked) => setLocalAnim({ ...localAnim, enabled: checked })}
                />
              </div>

              {localAnim.enabled && (
                <div className="space-y-4 pt-2">
                  <div>
                    <Label className="text-xs uppercase tracking-widest text-text-dark/60 font-bold mb-1.5 block">Select Animation</Label>
                    <Select 
                      value={localAnim.type}
                      onValueChange={(val) => setLocalAnim({ ...localAnim, type: val })}
                    >
                      <SelectTrigger className="h-11 rounded-xl bg-white font-semibold">
                        <SelectValue placeholder="Choose celebration..." />
                      </SelectTrigger>
                      <SelectContent className="z-[9999]">
                        {ANIMATION_OPTIONS.map(opt => (
                          <SelectItem key={opt.value} value={opt.value} className="font-medium">
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button 
                    type="button"
                    variant="outline"
                    onClick={() => setPreviewActive(true)}
                    className="w-full h-11 rounded-xl border-primary/30 text-primary font-bold hover:bg-primary/5 flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-primary" /> Preview Animation ✨
                  </Button>
                </div>
              )}
            </div>

            {/* Global Fallback Ending */}
            <div className="space-y-4 bg-primary/5 p-5 rounded-2xl border border-primary/20">
              <h3 className="font-bold text-lg text-primary tracking-tight">Global Fallback Ending</h3>
              <p className="text-xs text-muted-foreground font-semibold">Shows when an option's 'Next' is set to 'End 🏁' and no specific ending is selected.</p>
              <div className="space-y-3">
                <div>
                  <Label className="text-xs uppercase tracking-widest text-text-dark/60 font-bold">Main Message</Label>
                  <Input 
                    value={localEnding.title}
                    onChange={(e) => setLocalEnding({ ...localEnding, title: e.target.value })}
                    className="stitched-input text-md font-bold mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-widest text-text-dark/60 font-bold">Optional Sub Message</Label>
                  <Textarea 
                    value={localEnding.subtitle}
                    onChange={(e) => setLocalEnding({ ...localEnding, subtitle: e.target.value })}
                    className="stitched-input text-sm mt-1"
                  />
                </div>
              </div>
            </div>

            {/* Custom Endings */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg text-accent tracking-tight">Custom Endings</h3>
                 <Button onClick={addEnding} size="sm" className="h-8 text-xs font-bold bg-premium-gradient rounded-full">
                  <Plus className="w-3 h-3 mr-1" /> Add Ending
                 </Button>
              </div>
              
              <div className="space-y-4">
                {localEndings.length === 0 && (
                  <div className="text-center py-6 border-2 border-dashed border-secondary rounded-2xl bg-secondary/10 text-muted-foreground text-sm font-semibold">
                    No custom endings yet. Create one! ✨
                  </div>
                )}
                {localEndings.map((e, index) => (
                  <div key={e.id} className="relative bg-white border border-secondary/50 rounded-2xl p-4 shadow-sm group hover:border-accent/30 transition-all">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => deleteEnding(e.id)}
                      className="absolute top-2 right-2 w-7 h-7 text-muted-foreground hover:text-accent hover:bg-accent/10 rounded-full"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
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

      <EndingAnimationOverlay
        type={localAnim.type}
        active={previewActive}
        onComplete={() => setPreviewActive(false)}
      />
    </>
  );
};
