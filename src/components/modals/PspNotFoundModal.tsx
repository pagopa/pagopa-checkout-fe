import { Box, Button, Typography } from "@mui/material";
import React from "react";
import { useTranslation } from "react-i18next";
import InformationModal from "./InformationModal";

export function PspNotFoundModal(props: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  return (
    <InformationModal
      open={props.open}
      onClose={props.onClose}
      maxWidth="sm"
      hideIcon={true}
      title={t("pspUnavailable.title")}
      titleId="pspNotFoundTitleId"
    >
      <Typography
        variant="body1"
        component={"div"}
        sx={{ whiteSpace: "pre-line" }}
        id="pspNotFoundBodyId"
      >
        {t("pspUnavailable.body")}
      </Typography>
      <Box display="flex" justifyContent="flex-end" sx={{ mt: 3 }}>
        <Button
          variant="contained"
          onClick={props.onClose}
          id="pspNotFoundCtaId"
        >
          {t("pspUnavailable.cta.primary")}
        </Button>
      </Box>
    </InformationModal>
  );
}
