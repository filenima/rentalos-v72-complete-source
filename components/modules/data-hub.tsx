"use client";

import * as React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataImportExport } from "@/components/modules/data-import-export";
import { ImportWizard } from "@/components/modules/import-wizard";
import { Sparkles, Download } from "lucide-react";

/**
 * DataHub (v5) — هاب داده با درون‌ریزی پیشرفتهٔ نگاشت ستون + صادرکرد
 * ============================================================================
 * درخواست مالک: «ستون‌هایی که درست تشخیص داده نمی‌شوند را کاربر بتواند
 * دستی انتخاب کند چه ستونی برای چیست» — ImportWizard جدید (۴ مرحله:
 * آپلود → نگاشت ستون → درون‌ریزی → گزارش) این را کامل پیاده می‌کند.
 *
 * Task 3-a: تب‌ها کنترل‌شده شدند و مؤلفهٔ قدیمی (DataImportExport) داخل این
 * هاب با «export» باز می‌شود تا مسیر درون‌ریزی تکراری دیده نشود؛ اگر کاربر
 * از تب قدیمی «واردات داده» استفاده کند، بنر هدایت به ویزارد هوشمند دارد.
 */

export function DataHub() {
  const [tab, setTab] = React.useState<"import" | "export">("import");
  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v === "export" ? "export" : "import")} dir="rtl" className="w-full">
      <TabsList className="mb-4 grid w-full max-w-md grid-cols-2">
        <TabsTrigger value="import" className="gap-1.5 text-[13px]">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          درون‌ریزی هوشمند
        </TabsTrigger>
        <TabsTrigger value="export" className="gap-1.5 text-[13px]">
          <Download className="h-4 w-4" aria-hidden="true" />
          صادرکرد داده
        </TabsTrigger>
      </TabsList>
      <TabsContent value="import">
        <ImportWizard />
      </TabsContent>
      <TabsContent value="export">
        <DataImportExport
          initialTab="export"
          onNavigateSmartImport={() => setTab("import")}
        />
      </TabsContent>
    </Tabs>
  );
}
