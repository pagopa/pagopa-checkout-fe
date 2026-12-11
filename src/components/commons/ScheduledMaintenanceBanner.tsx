import React from "react";
import { Alert, AlertTitle, Box, Link } from "@mui/material";
import { useTranslation } from "react-i18next";

export function ScheduledMaintenanceBanner() {
  const { t } = useTranslation();
  return (
    <Alert severity="info" variant="standard" sx={{ alignItems: "center" }}>
      <AlertTitle>{t("ScheduledMaintenanceBanner.titleKey")}</AlertTitle>
      <Box
        component="div"
        sx={{
          "@media (max-width: 1024px)": {
            whiteSpace: "normal",
          },
        }}
      >
        {t("ScheduledMaintenanceBanner.bodyKey")}
      </Box>
    </Alert>
  );
}
