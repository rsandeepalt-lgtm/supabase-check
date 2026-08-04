import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { COLLEGE_YEARS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function ProfileSetupDialog() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [collegeYear, setCollegeYear] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && user && profile && (!profile.full_name || !profile.college_year)) {
      setFullName(profile.full_name ?? "");
      setCollegeYear(profile.college_year ?? "");
      setOpen(true);
    }
  }, [loading, user, profile]);

  async function save() {
    if (!user) return;
    if (!fullName.trim()) {
      toast.error("Please enter your full name");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName.trim().slice(0, 100), college_year: collegeYear || null })
      .eq("id", user.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refreshProfile();
    setOpen(false);
    toast.success("Profile saved");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Welcome to DU Book Nook</DialogTitle>
          <DialogDescription>Tell fellow students who they&apos;re dealing with.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="setup-name">Full name</Label>
            <Input
              id="setup-name"
              value={fullName}
              maxLength={100}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Sharma"
            />
          </div>
          <div className="space-y-2">
            <Label>College year</Label>
            <Select value={collegeYear} onValueChange={setCollegeYear}>
              <SelectTrigger>
                <SelectValue placeholder="Select your year" />
              </SelectTrigger>
              <SelectContent>
                {COLLEGE_YEARS.map((y) => (
                  <SelectItem key={y} value={y}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button className="w-full" onClick={save} disabled={saving}>
            {saving ? "Saving..." : "Save and continue"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}