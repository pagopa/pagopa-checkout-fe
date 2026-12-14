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
          maxWidth: "450px",
          whiteSpace: "normal",
          overflowWrap: "break-word",
        }}
      >
        {t("ScheduledMaintenanceBanner.bodyKey")}{" "}
        <Link
          href="https://status.platform.pagopa.it/it/maintenance/1155993"
          target="_blank"
          rel="noreferrer"
          sx={{ fontWeight: 600 }}
        >
          {t("ScheduledMaintenanceBanner.linkTextKey")}
        </Link>
      </Box>
    </Alert>
  );
}
