import { Box, Typography, Button } from "@mui/material";
import * as O from "fp-ts/Option";
import * as B from "fp-ts/boolean";
import { pipe } from "fp-ts/function";
import React from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { getConfigOrThrow } from "../../../../utils/config/config";
import { CreateSessionResponse } from "../../../../../generated/definitions/payment-ecommerce/CreateSessionResponse";
import { SessionPaymentMethodResponse } from "../../../../../generated/definitions/payment-ecommerce/SessionPaymentMethodResponse";
import { FormButtons } from "../../../../components/FormButtons/FormButtons";
import ErrorModal from "../../../../components/modals/ErrorModal";
import { useAppDispatch } from "../../../../redux/hooks/hooks";
import { CheckoutRoutes } from "../../../../routes/models/routeModel";
import {
  activatePayment,
  getFees,
  npgSessionsFields,
  retrieveCardData,
} from "../../../../utils/api/helper";
import createBuildConfig from "../../../../utils/buildConfig";
import { ErrorsType } from "../../../../utils/errors/checkErrorsModel";
import { clearNavigationEvents } from "../../../../utils/eventListeners";
import {
  SessionItems,
  setSessionItem,
} from "../../../../utils/storage/sessionStorage";
import { setThreshold } from "../../../../redux/slices/threshold";
import InformationModal from "../../../../components/modals/InformationModal";
import { onErrorActivate } from "../../../../utils/api/transactionsErrorHelper";
import { IframeCardField } from "./IframeCardField";
import type { FieldId, FieldStatus, FormStatus } from "./types";
import { IdFields } from "./types";

// keeps the text available to assistive technologies while hiding it visually
const visuallyHidden = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
} as const;

interface Props {
  loading?: boolean;
  onCancel: () => void;
  onSubmit?: (bin: string) => void;
  hideCancel?: boolean;
}

const initialFieldStatus: FieldStatus = {
  isValid: undefined,
  errorCode: null,
  errorMessage: null,
};

const initialFieldsState: FormStatus = Object.values(
  IdFields
).reduce<FormStatus>(
  (acc, idField) => ({ ...acc, [idField]: initialFieldStatus }),
  {} as FormStatus
);

export interface RetrievePaymentSessionDeps {
  paymentMethodId: string;
  orderId: string;
  onError: (m: string) => void;
  onSuccess: (belowThreshold: boolean) => void;
  onPspNotFound: () => void;
  navigate: (path: string) => void;
  setLoading: (loading: boolean) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const handleSessionPaymentMethodResponse = (
  resp: any,
  onError: (m: string) => void,
  onSuccess: (belowThreshold: boolean) => void,
  onPspNotFound: () => void
) => {
  const decoded = SessionPaymentMethodResponse.decode(resp);
  const maybeBin = pipe(
    decoded,
    O.fromEither,
    O.chain((r) => O.fromNullable(r.bin))
  );
  pipe(
    maybeBin,
    O.fold(
      () => onError(ErrorsType.GENERIC_ERROR),
      () => void getFees(onSuccess, onPspNotFound, onError, resp.bin)
    )
  );
};

export const retrievePaymentSessionFn = async (
  deps: RetrievePaymentSessionDeps
) => {
  const {
    paymentMethodId,
    orderId,
    onError,
    onSuccess,
    onPspNotFound,
    navigate,
    setLoading,
  } = deps;

  const isPspPageEnabled =
    localStorage.getItem(SessionItems.enablePspPage) === "true";

  await retrieveCardData({
    paymentId: paymentMethodId,
    orderId,
    onError,
    onResponseSessionPaymentMethod: (resp) => {
      if (isPspPageEnabled) {
        pipe(
          SessionPaymentMethodResponse.decode(resp),
          O.fromEither,
          O.chain((r) => O.fromNullable(r.bin)),
          O.fold(
            () => onError(ErrorsType.GENERIC_ERROR),
            () => {
              setLoading(false);
              navigate(`/${CheckoutRoutes.LISTA_PSP}`);
            }
          )
        );
        return;
      }
      handleSessionPaymentMethodResponse(
        resp,
        onError,
        onSuccess,
        onPspNotFound
      );
    },
  });
};

// eslint-disable-next-line sonarjs/cognitive-complexity
export default function IframeCardForm(props: Props) {
  const { onCancel, hideCancel } = props;
  const [errorModalOpen, setErrorModalOpen] = React.useState(false);
  const [pspNotFoundModal, setPspNotFoundModalOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [form, setForm] = React.useState<CreateSessionResponse>();
  const [activeField, setActiveField] = React.useState<FieldId | undefined>(
    undefined
  );
  const [formStatus, setFormStatus] =
    React.useState<FormStatus>(initialFieldsState);
  // fields left at least once: errors are shown only after the first blur,
  // so users (and screen readers) are not interrupted while still typing
  const [touchedFields, setTouchedFields] = React.useState<
    Partial<Record<FieldId, boolean>>
  >({});
  const activeFieldRef = React.useRef<FieldId | undefined>(undefined);
  const dispatch = useAppDispatch();

  const [buildInstance, setBuildInstance] = React.useState();

  const formIsValid = (fieldFormStatus: FormStatus) =>
    Object.values(fieldFormStatus).every((el) => el.isValid);

  const [isAllFieldsLoaded, setIsAllFieldsLoaded] = React.useState(false);

  const onError = (m: string) => {
    setLoading(false);
    setError(m);
    setErrorModalOpen(true);
  };

  const onNpgSessionsError = (m: string) => {
    pipe(
      m !== ErrorsType.UNAUTHORIZED,
      B.fold(
        () => {
          setSessionItem(
            SessionItems.loginOriginPage,
            `${location.pathname}${location.search}`
          );
          navigate(`/${CheckoutRoutes.AUTH_EXPIRED}`);
        },
        () => onError(m)
      )
    );
  };

  const navigate = useNavigate();

  const onSuccess = (belowThreshold: boolean) => {
    dispatch(setThreshold({ belowThreshold }));
    navigate(`/${CheckoutRoutes.RIEPILOGO_PAGAMENTO}`);
  };

  const onPspNotFound = () => {
    setLoading(false);
    setPspNotFoundModalOpen(true);
  };

  const retrievePaymentSession = (paymentMethodId: string, orderId: string) =>
    retrievePaymentSessionFn({
      paymentMethodId,
      orderId,
      onError,
      onSuccess,
      onPspNotFound,
      navigate,
      setLoading,
    });

  const updateActiveField = (id: FieldId | undefined) => {
    // eslint-disable-next-line functional/immutable-data
    activeFieldRef.current = id;
    setActiveField(id);
  };

  const onChange = (id: FieldId, status: FieldStatus) => {
    if (Object.keys(IdFields).includes(id)) {
      updateActiveField(id);
      setFormStatus((fields) => ({
        ...fields,
        [id]: status,
      }));
    }
  };

  React.useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const config = getConfigOrThrow();
      // the card form iframe is still hosted by Nexi, so its postMessage
      // origin is the NPG web origin, not the SDK script URL's (platform CDN)
      const npgWebOrigin = config.CHECKOUT_NPG_SDK_WEB_ORIGIN;

      if (event.origin !== npgWebOrigin) {
        return;
      }

      if (typeof event.data !== "object" || !event.data) {
        return;
      }
      const { event: eventName, id } = event.data;
      const isKnownField = Object.keys(IdFields).includes(id);
      if (eventName === "FIELD_FOCUSSED" && isKnownField) {
        updateActiveField(id);
      } else if (eventName === "FIELD_BLURRED") {
        const blurredField: FieldId | undefined = isKnownField
          ? id
          : activeFieldRef.current;
        if (blurredField) {
          setTouchedFields((touched) => ({ ...touched, [blurredField]: true }));
        }
        updateActiveField(undefined);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  React.useEffect(() => {
    if (!form) {
      const onResponse = (body: CreateSessionResponse) => {
        setSessionItem(SessionItems.orderId, body.orderId);
        setSessionItem(SessionItems.correlationId, body.correlationId);
        setForm(body);
        const onReadyForPayment = () => {
          void activatePayment({
            onResponseActivate: retrievePaymentSession,
            onErrorActivate: (faultCodeCategory, faultCodeDetail) =>
              onErrorActivate(
                faultCodeCategory,
                faultCodeDetail,
                onError,
                navigate
              ),
          });
        };

        const onPaymentComplete = () => {
          clearNavigationEvents();
          navigate(`/${CheckoutRoutes.ESITO}`, { replace: true });
        };

        const onPaymentRedirect = (urlredirect: string) => {
          clearNavigationEvents();
          window.location.replace(urlredirect);
        };

        const onBuildError = () => {
          setLoading(false);
          navigate(`/${CheckoutRoutes.ERRORE}`, { replace: true });
        };

        const onAllFieldsLoaded = () => {
          setLoading(false);
          setIsAllFieldsLoaded(true);
        };

        try {
          const newBuild = new Build(
            createBuildConfig({
              onChange,
              onReadyForPayment,
              onPaymentComplete,
              onPaymentRedirect,
              onBuildError,
              onAllFieldsLoaded,
            })
          );
          setBuildInstance(newBuild);
        } catch {
          onBuildError();
        }
      };

      void (async () => {
        void npgSessionsFields(onNpgSessionsError, onResponse);
      })();
    }
  }, [form?.orderId]);

  const handleSubmit = (e: React.FormEvent) => {
    try {
      e.preventDefault();
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      buildInstance.confirmData(() => setLoading(true));
    } catch (e) {
      onError(ErrorsType.GENERIC_ERROR);
    }
  };

  const { t } = useTranslation();

  return (
    <>
      <form id="iframe-card-form" onSubmit={handleSubmit}>
        <Typography component="p" sx={visuallyHidden}>
          {t("inputCardPage.allFieldsRequired")}
        </Typography>
        <Box>
          <Box>
            <IframeCardField
              label={t("inputCardPage.formFields.number")}
              fields={form?.paymentMethodData.form}
              id={"CARD_NUMBER"}
              errorCode={formStatus.CARD_NUMBER?.errorCode}
              errorMessage={formStatus.CARD_NUMBER?.errorMessage}
              isValid={formStatus.CARD_NUMBER?.isValid}
              isTouched={touchedFields.CARD_NUMBER}
              activeField={activeField}
              isAllFieldsLoaded={isAllFieldsLoaded}
            />
          </Box>
          <Box
            display={"flex"}
            justifyContent={"space-between"}
            sx={{ gap: 2 }}
          >
            <Box sx={{ flex: "1 1 0" }}>
              <IframeCardField
                label={t("inputCardPage.formFields.expirationDate")}
                fields={form?.paymentMethodData.form}
                id={"EXPIRATION_DATE"}
                errorCode={formStatus.EXPIRATION_DATE?.errorCode}
                errorMessage={formStatus.EXPIRATION_DATE?.errorMessage}
                isValid={formStatus.EXPIRATION_DATE?.isValid}
                isTouched={touchedFields.EXPIRATION_DATE}
                activeField={activeField}
                isAllFieldsLoaded={isAllFieldsLoaded}
              />
            </Box>
            <Box width="50%">
              <IframeCardField
                label={t("inputCardPage.formFields.cvv")}
                fields={form?.paymentMethodData.form}
                id={"SECURITY_CODE"}
                errorCode={formStatus.SECURITY_CODE?.errorCode}
                errorMessage={formStatus.SECURITY_CODE?.errorMessage}
                isValid={formStatus.SECURITY_CODE?.isValid}
                isTouched={touchedFields.SECURITY_CODE}
                activeField={activeField}
                isAllFieldsLoaded={isAllFieldsLoaded}
              />
            </Box>
          </Box>
          <Box>
            <IframeCardField
              label={t("inputCardPage.formFields.name")}
              fields={form?.paymentMethodData.form}
              id={"CARDHOLDER_NAME"}
              errorCode={formStatus.CARDHOLDER_NAME?.errorCode}
              errorMessage={formStatus.CARDHOLDER_NAME?.errorMessage}
              isValid={formStatus.CARDHOLDER_NAME?.isValid}
              isTouched={touchedFields.CARDHOLDER_NAME}
              activeField={activeField}
              isAllFieldsLoaded={isAllFieldsLoaded}
            />
          </Box>
        </Box>
        <FormButtons
          idCancel="cancel"
          idSubmit="submit"
          loadingSubmit={loading}
          type="submit"
          submitTitle="paymentNoticePage.formButtons.submit"
          cancelTitle="paymentNoticePage.formButtons.cancel"
          disabledSubmit={loading || !formIsValid(formStatus)}
          handleSubmit={handleSubmit}
          handleCancel={onCancel}
          hideCancel={hideCancel}
        />
      </form>
      {!!errorModalOpen && (
        <ErrorModal
          error={error}
          open={errorModalOpen}
          onClose={() => {
            setErrorModalOpen(false);
            navigate(`/${CheckoutRoutes.ERRORE}`, { replace: true });
          }}
          titleId="iframeCardFormErrorTitleId"
          errorId="iframeCardFormErrorId"
          bodyId="iframeCardFormErrorBodyId"
        />
      )}
      {!!pspNotFoundModal && (
        <InformationModal
          open={pspNotFoundModal}
          onClose={() => {
            setPspNotFoundModalOpen(false);
            navigate(`/${CheckoutRoutes.SCEGLI_METODO}`, { replace: true });
          }}
          maxWidth="sm"
          hideIcon={true}
        >
          <Typography
            variant="h6"
            component={"div"}
            sx={{ pb: 2 }}
            id="pspNotFoundTitleId"
          >
            {t("pspUnavailable.title")}
          </Typography>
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
              onClick={() => {
                setPspNotFoundModalOpen(false);
                navigate(`/${CheckoutRoutes.SCEGLI_METODO}`, { replace: true });
              }}
              id="pspNotFoundCtaId"
            >
              {t("pspUnavailable.cta.primary")}
            </Button>
          </Box>
        </InformationModal>
      )}
    </>
  );
}
