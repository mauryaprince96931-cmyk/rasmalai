import React, { useEffect } from 'react';
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

interface EntryMessage {
  title: string;
  subtitle: string;
}

interface EntryMessageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entryMessage: EntryMessage;
  setEntryMessage: (entryMessage: EntryMessage) => void;
}

export const EntryMessageDialog: React.FC<EntryMessageDialogProps> = ({
  open,
  onOpenChange,
  entryMessage,
  setEntryMessage,
}) => {
  const [localEntry, setLocalEntry] = React.useState(entryMessage);

  useEffect(() => {
    if (open) {
      setLocalEntry(entryMessage);
    }
  }, [open, entryMessage]);

  const handleSave = () => {
    setEntryMessage(localEntry);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="sm:max-w-[450px] rounded-[28px] sm:rounded-[32px] border-none bg-white p-5 sm:p-8 shadow-soft overscroll-contain"
      >
        <DialogTitle className="text-2xl font-heading font-extrabold text-[#5A3E3B]">Entry screen settings 💖</DialogTitle>
        <div className="space-y-6 pt-6">
          <div className="space-y-4 bg-primary/5 p-5 rounded-2xl border border-primary/20">
            <h3 className="font-bold text-lg text-[#b83254] tracking-tight">Main greeting</h3>
            <p className="text-xs text-muted-foreground font-semibold">The first message shown when someone opens the app.</p>
            <div className="space-y-3">
              <div>
                <Label htmlFor="entry-title" className="text-xs font-semibold text-text-dark/70">Title</Label>
                <Input 
                  id="entry-title"
                  value={localEntry.title}
                  onChange={(e) => setLocalEntry({ ...localEntry, title: e.target.value })}
                  className="stitched-input text-md font-bold mt-1"
                  placeholder="Hey cutie! 💖"
                />
              </div>
              <div>
                <Label htmlFor="entry-subtitle" className="text-xs font-semibold text-text-dark/70">Subtitle</Label>
                <Textarea 
                  id="entry-subtitle"
                  value={localEntry.subtitle}
                  onChange={(e) => setLocalEntry({ ...localEntry, subtitle: e.target.value })}
                  className="stitched-input text-sm mt-1 min-h-[100px]"
                  placeholder="I made something just for you… 🥺"
                />
              </div>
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
