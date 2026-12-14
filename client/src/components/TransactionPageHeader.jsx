import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import ThemeSelector from "./ThemeSelector";

const TransactionPageHeader = () => {
  const navigate = useNavigate();

  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <Button variant="ghost" onClick={() => navigate("/")} className="gap-2">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </Button>
      <ThemeSelector />
    </div>
  );
};

export default TransactionPageHeader;
