import React from "react";
import ReactDOM from "react-dom/client";
import { VisitMinutesPage } from "./pages/VisitMinutesPage";
// TDesign 全量样式（返工轮 1：v1 缺失导致主题变量 --td-* 缺失、弹层/下拉/控件无样式）
import "tdesign-react/es/style/index.css";
import "./styles.css";

// 极简路由解析：/workbench/visits/:id/minutes + mock 状态查询参数
// ?state=generating|success|validation_failed|consent_withdrawn
// ?recording=0 → 无录音（手写要点原文 fallback）
const path = window.location.pathname;
const m = path.match(/\/workbench\/visits\/([^/]+)\/minutes/);
const visitId = m ? m[1] : "v-2026-1201-0001";
const params = new URLSearchParams(window.location.search);
const mockState = (params.get("state") ?? "success") as
  | "generating"
  | "success"
  | "validation_failed"
  | "consent_withdrawn";
const withRecording = params.get("recording") !== "0";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <VisitMinutesPage
      visitId={visitId}
      mockState={mockState}
      withRecording={withRecording}
      latencyMs={0}
    />
  </React.StrictMode>,
);
