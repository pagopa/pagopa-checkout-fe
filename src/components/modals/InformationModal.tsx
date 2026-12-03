/* eslint-disable functional/immutable-data */
/* eslint-disable @typescript-eslint/ban-types */
import CloseIcon from "@mui/icons-material/Close";
import { Dialog, DialogContent, DialogTitle, useTheme } from "@mui/material";
import IconButton from "@mui/material/IconButton";
import React from "react";
import { useTranslation } from "react-i18next";

function InformationModal(props: {
  open: boolean;
  onClose: () => void;
  id?: string;
  hideIcon?: boolean;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  maxWidth?: "xs" | "sm" | "lg";
  titleId?: string;
  title?: React.ReactNode;
  titleSx?: { pt?: number; pb?: number };
  ctaId?: string;
  bodyId?: string;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <Dialog
      maxWidth={props.maxWidth}
      PaperProps={{
        style: {
          ...props.style,
        },
        sx: {
          width: "auto",
          borderRadius: 1,
          bgcolor: theme.palette.background.default,
        },
      }}
      fullWidth
      open={props.open}
      onClose={props.onClose}
      aria-labelledby={props.titleId}
    >
      {!props.hideIcon && (
        <IconButton
          aria-label={t("ariaLabels.close")}
          onClick={() => props.onClose()}
          sx={{
            position: "absolute",
            right: 8,
            top: 8,
            color: "action.active",
          }}
        >
          <CloseIcon />
        </IconButton>
      )}
      {props.title && (
        <DialogTitle
          id={props.titleId}
          variant="h6"
          component="h2"
          sx={{ m: 0, px: 4, pt: 8, pb: 2, ...props.titleSx }}
        >
          {props.title}
        </DialogTitle>
      )}
      <DialogContent sx={{ p: 4 }}>{props.children}</DialogContent>
    </Dialog>
  );
}

InformationModal.defaultProps = {
  maxWidth: "lg",
};

export default InformationModal;
