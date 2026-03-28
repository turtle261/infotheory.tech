mod aixi_demo;

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::sync::Arc;
use wasm_bindgen::prelude::*;

const COMP_BACKEND_ZPAQ: &str = "zpaq";
const COMP_BACKEND_RATE_AC: &str = "rate-ac";
const COMP_BACKEND_RWKV7: &str = "rwkv7";
const COMP_BACKEND_MAMBA: &str = "mamba";
const RATE_BACKEND_ROSA: &str = "rosaplus";
const RATE_BACKEND_CTW: &str = "ctw";
const RATE_BACKEND_FAC_CTW: &str = "fac-ctw";
const RATE_BACKEND_ZPAQ: &str = "zpaq";
const RATE_BACKEND_MIXTURE: &str = "mixture";
const RATE_BACKEND_MATCH: &str = "match";
const RATE_BACKEND_SPARSE_MATCH: &str = "sparse-match";
const RATE_BACKEND_PPMD: &str = "ppmd";
const RATE_BACKEND_RWKV7: &str = "rwkv7";
const RATE_BACKEND_MAMBA: &str = "mamba";
pub(crate) const DEFAULT_HOSTED_RWKV_METHOD: &str = "cfg:hidden=64,layers=1,intermediate=128,decay_rank=8,a_rank=8,v_rank=8,g_rank=16,seed=7,train=none,lr=0.0,stride=1";
pub(crate) const DEFAULT_HOSTED_MAMBA_METHOD: &str = "cfg:hidden=64,layers=1,intermediate=128,state=8,conv=3,dt_rank=4,seed=7,train=none,lr=0.0,stride=1";

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "snake_case")]
pub struct OperationRequest {
    pub op: String,
    pub file1: String,
    pub file2: Option<String>,
    pub max_order: Option<i64>,
    pub method: Option<String>,
    pub variant: Option<String>,
    pub rate_backend: Option<String>,
    pub ncd_backend: Option<String>,
    pub mixture_spec: Option<MixtureSpecRequest>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub struct MixtureSpecRequest {
    pub kind: String,
    pub schedule: Option<String>,
    pub alpha: Option<f64>,
    pub decay: Option<f64>,
    pub experts: Vec<MixtureExpertRequest>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub struct MixtureExpertRequest {
    pub name: Option<String>,
    pub weight: Option<f64>,
    pub max_order: Option<i64>,
    pub backend: String,
    pub mixture_spec: Option<MixtureSpecRequest>,
    pub method: Option<String>,
    pub depth: Option<usize>,
    pub memory_mb: Option<usize>,
    pub hash_bits: Option<usize>,
    pub min_len: Option<usize>,
    pub max_len: Option<usize>,
    pub gap_min: Option<usize>,
    pub gap_max: Option<usize>,
    pub base_mix: Option<f64>,
    pub confidence_scale: Option<f64>,
}

#[derive(Debug, Clone, Serialize)]
pub struct OperationResponse {
    pub ok: bool,
    pub op: String,
    pub result: f64,
    pub details: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct ErrorResponse {
    pub ok: bool,
    pub error: String,
}

fn as_bytes(s: &str) -> Vec<u8> {
    s.as_bytes().to_vec()
}

fn parse_variant(v: Option<&str>) -> infotheory::NcdVariant {
    match v.unwrap_or("vitanyi").trim().to_ascii_lowercase().as_str() {
        "sym" | "sym_vitanyi" | "ncd_sym" => infotheory::NcdVariant::SymVitanyi,
        "cons" | "ncd_cons" => infotheory::NcdVariant::Cons,
        "sym_cons" | "ncd_sym_cons" => infotheory::NcdVariant::SymCons,
        _ => infotheory::NcdVariant::Vitanyi,
    }
}

fn unsupported(message: &str) -> JsValue {
    to_js_value(&ErrorResponse {
        ok: false,
        error: message.to_string(),
    })
}

fn to_js_value<T: Serialize>(value: &T) -> JsValue {
    value
        .serialize(&serde_wasm_bindgen::Serializer::json_compatible())
        .unwrap_or(JsValue::NULL)
}

fn normalize_backend(v: Option<&str>) -> Option<String> {
    let raw = v?.trim().to_ascii_lowercase();
    if raw.is_empty() { None } else { Some(raw) }
}

fn parse_max_order(req: &OperationRequest) -> i64 {
    req.max_order.unwrap_or(8)
}

fn hosted_method_or_default(raw: Option<&str>, default_method: &str) -> String {
    raw.map(str::trim)
        .filter(|value| !value.is_empty())
        .unwrap_or(default_method)
        .to_string()
}

pub(crate) fn hosted_rwkv_method(raw: Option<&str>) -> Result<String, String> {
    let method = hosted_method_or_default(raw, DEFAULT_HOSTED_RWKV_METHOD);
    match infotheory::rwkvzip::parse_method_spec(&method).map_err(|err| err.to_string())? {
        infotheory::rwkvzip::MethodSpec::Online { .. } => Ok(method),
        infotheory::rwkvzip::MethodSpec::File { .. } => {
            Err("this hosted workspace demo only exposes cfg-based rwkv7 methods, not file-backed models".to_string())
        }
    }
}

pub(crate) fn hosted_mamba_method(raw: Option<&str>) -> Result<String, String> {
    let method = hosted_method_or_default(raw, DEFAULT_HOSTED_MAMBA_METHOD);
    match infotheory::mambazip::parse_method_spec(&method).map_err(|err| err.to_string())? {
        infotheory::mambazip::MethodSpec::Online { .. } => Ok(method),
        infotheory::mambazip::MethodSpec::File { .. } => {
            Err("this hosted workspace demo only exposes cfg-based mamba methods, not file-backed models".to_string())
        }
    }
}

fn parse_mixture_kind(kind: &str) -> Result<infotheory::MixtureKind, String> {
    infotheory::parse_mixture_kind_name(kind)
}

fn parse_mixture_schedule(schedule: &str) -> Result<infotheory::MixtureScheduleMode, String> {
    infotheory::parse_mixture_schedule_name(schedule)
}

fn parse_mixture_expert_backend(
    expert: &MixtureExpertRequest,
    depth: usize,
) -> Result<infotheory::RateBackend, String> {
    if depth == 0 {
        return Err("mixture spec nesting too deep".to_string());
    }
    let backend = expert.backend.trim().to_ascii_lowercase();
    match backend.as_str() {
        RATE_BACKEND_ROSA => Ok(infotheory::RateBackend::RosaPlus),
        RATE_BACKEND_CTW => Ok(infotheory::RateBackend::Ctw {
            depth: expert.depth.unwrap_or(20),
        }),
        RATE_BACKEND_FAC_CTW => {
            let depth = expert.depth.unwrap_or(20);
            Ok(infotheory::RateBackend::FacCtw {
                base_depth: depth,
                num_percept_bits: 8,
                encoding_bits: 8,
            })
        }
        RATE_BACKEND_ZPAQ => Err(
            "mixture expert backend 'zpaq' is not exposed by this hosted workspace demo"
                .to_string(),
        ),
        RATE_BACKEND_MATCH => Ok(infotheory::RateBackend::Match {
            hash_bits: expert.hash_bits.unwrap_or(20),
            min_len: expert.min_len.unwrap_or(4),
            max_len: expert.max_len.unwrap_or(255),
            base_mix: expert.base_mix.unwrap_or(0.02),
            confidence_scale: expert.confidence_scale.unwrap_or(1.0),
        }),
        RATE_BACKEND_SPARSE_MATCH => Ok(infotheory::RateBackend::SparseMatch {
            hash_bits: expert.hash_bits.unwrap_or(19),
            min_len: expert.min_len.unwrap_or(3),
            max_len: expert.max_len.unwrap_or(64),
            gap_min: expert.gap_min.unwrap_or(1),
            gap_max: expert.gap_max.unwrap_or(2),
            base_mix: expert.base_mix.unwrap_or(0.05),
            confidence_scale: expert.confidence_scale.unwrap_or(1.0),
        }),
        RATE_BACKEND_PPMD => Ok(infotheory::RateBackend::Ppmd {
            order: expert
                .depth
                .or_else(|| expert.max_order.and_then(|v| usize::try_from(v).ok()))
                .unwrap_or(10),
            memory_mb: expert.memory_mb.unwrap_or(64),
        }),
        RATE_BACKEND_RWKV7 => {
            let method = hosted_rwkv_method(expert.method.as_deref())?;
            Ok(infotheory::RateBackend::Rwkv7Method { method })
        }
        RATE_BACKEND_MAMBA => {
            let method = hosted_mamba_method(expert.method.as_deref())?;
            Ok(infotheory::RateBackend::MambaMethod { method })
        }
        RATE_BACKEND_MIXTURE => {
            let nested = expert
                .mixture_spec
                .as_ref()
                .ok_or_else(|| "mixture experts require nested 'mixture_spec'".to_string())?;
            Ok(infotheory::RateBackend::Mixture {
                spec: Arc::new(parse_mixture_spec_request_with_depth(nested, depth - 1)?),
            })
        }
        other => Err(format!("unsupported mixture expert backend '{other}'")),
    }
}

pub(crate) fn parse_mixture_spec_request(
    raw: &MixtureSpecRequest,
) -> Result<infotheory::MixtureSpec, String> {
    parse_mixture_spec_request_with_depth(raw, infotheory::MAX_MIXTURE_NESTING)
}

fn parse_mixture_spec_request_with_depth(
    raw: &MixtureSpecRequest,
    depth: usize,
) -> Result<infotheory::MixtureSpec, String> {
    if depth == 0 {
        return Err("mixture spec nesting too deep".to_string());
    }
    let kind = parse_mixture_kind(&raw.kind)?;
    let schedule = raw
        .schedule
        .as_deref()
        .map(parse_mixture_schedule)
        .transpose()?
        .unwrap_or(infotheory::MixtureScheduleMode::Default);
    let mut experts = Vec::with_capacity(raw.experts.len());

    for (index, expert) in raw.experts.iter().enumerate() {
        let backend = parse_mixture_expert_backend(expert, depth)?;
        let max_order = if matches!(backend, infotheory::RateBackend::RosaPlus) {
            expert.max_order.unwrap_or(8)
        } else {
            -1
        };
        let weight = expert.weight.unwrap_or(1.0);
        if !weight.is_finite() || weight <= 0.0 {
            return Err(format!(
                "mixture expert {} has non-positive weight {weight}",
                index + 1
            ));
        }
        experts.push(infotheory::MixtureExpertSpec {
            name: expert.name.clone(),
            log_prior: weight.ln(),
            max_order,
            backend,
        });
    }

    let mut spec = infotheory::MixtureSpec::new(kind, experts).with_schedule(schedule);

    if let Some(alpha) = raw.alpha {
        spec = spec.with_alpha(alpha);
    }
    if let Some(decay) = raw.decay {
        spec = spec.with_decay(decay);
    }
    spec.validate()?;

    Ok(spec)
}

fn parse_mixture_spec(req: &OperationRequest) -> Result<infotheory::MixtureSpec, String> {
    let raw = req
        .mixture_spec
        .as_ref()
        .ok_or_else(|| "rate backend 'mixture' requires 'mixture_spec' in request".to_string())?;
    parse_mixture_spec_request(raw)
}

fn parse_rate_backend(req: &OperationRequest) -> Result<infotheory::RateBackend, String> {
    let name = normalize_backend(req.rate_backend.as_deref())
        .unwrap_or_else(|| RATE_BACKEND_ROSA.to_string());
    match name.as_str() {
        RATE_BACKEND_ROSA => Ok(infotheory::RateBackend::RosaPlus),
        RATE_BACKEND_CTW => {
            let depth = req
                .method
                .as_deref()
                .and_then(|m| m.trim().parse::<usize>().ok())
                .unwrap_or(20);
            Ok(infotheory::RateBackend::Ctw { depth })
        }
        RATE_BACKEND_FAC_CTW => {
            let depth = req
                .method
                .as_deref()
                .and_then(|m| m.trim().parse::<usize>().ok())
                .unwrap_or(20);
            Ok(infotheory::RateBackend::FacCtw {
                base_depth: depth,
                num_percept_bits: 8,
                encoding_bits: 8,
            })
        }
        RATE_BACKEND_ZPAQ => {
            Err("rate backend 'zpaq' is not exposed by this hosted workspace demo".to_string())
        }
        RATE_BACKEND_MATCH => Ok(infotheory::RateBackend::Match {
            hash_bits: 20,
            min_len: 4,
            max_len: 255,
            base_mix: 0.02,
            confidence_scale: 1.0,
        }),
        RATE_BACKEND_SPARSE_MATCH => Ok(infotheory::RateBackend::SparseMatch {
            hash_bits: 19,
            min_len: 3,
            max_len: 64,
            gap_min: 1,
            gap_max: 2,
            base_mix: 0.05,
            confidence_scale: 1.0,
        }),
        RATE_BACKEND_PPMD => Ok(infotheory::RateBackend::Ppmd {
            order: req
                .method
                .as_deref()
                .and_then(|m| m.trim().parse::<usize>().ok())
                .unwrap_or(10),
            memory_mb: 64,
        }),
        RATE_BACKEND_RWKV7 => {
            let method = hosted_rwkv_method(req.method.as_deref())?;
            Ok(infotheory::RateBackend::Rwkv7Method { method })
        }
        RATE_BACKEND_MAMBA => {
            let method = hosted_mamba_method(req.method.as_deref())?;
            Ok(infotheory::RateBackend::MambaMethod { method })
        }
        RATE_BACKEND_MIXTURE => {
            let spec = parse_mixture_spec(req)?;
            Ok(infotheory::RateBackend::Mixture {
                spec: Arc::new(spec),
            })
        }
        other => Err(format!(
            "rate backend '{other}' is not exposed by this hosted workspace demo"
        )),
    }
}

fn parse_compression_backend(
    req: &OperationRequest,
    rate_backend: &infotheory::RateBackend,
) -> Result<infotheory::CompressionBackend, String> {
    let selected = normalize_backend(req.ncd_backend.as_deref())
        .unwrap_or_else(|| COMP_BACKEND_RATE_AC.to_string());

    match selected.as_str() {
        COMP_BACKEND_ZPAQ => Err(
            "compression backend 'zpaq' is not exposed by this hosted workspace demo".to_string(),
        ),
        COMP_BACKEND_RATE_AC => Ok(infotheory::CompressionBackend::Rate {
            rate_backend: rate_backend.clone(),
            coder: infotheory::coders::CoderType::AC,
            framing: infotheory::compression::FramingMode::Raw,
        }),
        COMP_BACKEND_RWKV7 => {
            let method = hosted_rwkv_method(req.method.as_deref())?;
            Ok(infotheory::CompressionBackend::Rate {
                rate_backend: infotheory::RateBackend::Rwkv7Method { method },
                coder: infotheory::coders::CoderType::AC,
                framing: infotheory::compression::FramingMode::Raw,
            })
        }
        COMP_BACKEND_MAMBA => {
            let method = hosted_mamba_method(req.method.as_deref())?;
            Ok(infotheory::CompressionBackend::Rate {
                rate_backend: infotheory::RateBackend::MambaMethod { method },
                coder: infotheory::coders::CoderType::AC,
                framing: infotheory::compression::FramingMode::Raw,
            })
        }
        other => Err(format!(
            "compression backend '{other}' is not exposed by this hosted workspace demo"
        )),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn base_request() -> OperationRequest {
        OperationRequest {
            op: "entropy".to_string(),
            file1: "abab".to_string(),
            file2: None,
            max_order: Some(0),
            method: None,
            variant: None,
            rate_backend: Some(RATE_BACKEND_ROSA.to_string()),
            ncd_backend: None,
            mixture_spec: None,
        }
    }

    #[test]
    fn compression_backend_default_ignores_rate_backend_name() {
        let req = base_request();
        let rate = parse_rate_backend(&req).expect("rate backend should parse");
        let compression =
            parse_compression_backend(&req, &rate).expect("compression backend should parse");
        match compression {
            infotheory::CompressionBackend::Rate { .. } => {}
            _ => panic!("expected rate-ac default backend"),
        }
    }

    #[test]
    fn zpaq_rate_backend_is_rejected_in_hosted_demo() {
        let mut req = base_request();
        req.rate_backend = Some(RATE_BACKEND_ZPAQ.to_string());
        let err = parse_rate_backend(&req)
            .err()
            .expect("zpaq rate backend should be rejected");
        assert!(err.contains("not exposed by this hosted workspace demo"));
    }

    #[test]
    fn mixture_rate_backend_parses_from_request_spec() {
        let mut req = base_request();
        req.rate_backend = Some(RATE_BACKEND_MIXTURE.to_string());
        req.mixture_spec = Some(MixtureSpecRequest {
            kind: "bayes".to_string(),
            schedule: None,
            alpha: Some(0.01),
            decay: None,
            experts: vec![MixtureExpertRequest {
                name: Some("rosa_primary".to_string()),
                weight: Some(1.0),
                max_order: Some(8),
                backend: RATE_BACKEND_ROSA.to_string(),
                mixture_spec: None,
                method: None,
                depth: None,
                memory_mb: None,
                hash_bits: None,
                min_len: None,
                max_len: None,
                gap_min: None,
                gap_max: None,
                base_mix: None,
                confidence_scale: None,
            }],
        });

        let parsed = parse_rate_backend(&req).expect("mixture backend should parse");
        match parsed {
            infotheory::RateBackend::Mixture { .. } => {}
            _ => panic!("expected mixture backend"),
        }
    }

    fn nested_spec(depth: usize) -> MixtureSpecRequest {
        if depth == 0 {
            return MixtureSpecRequest {
                kind: "bayes".to_string(),
                schedule: None,
                alpha: Some(0.01),
                decay: None,
                experts: vec![MixtureExpertRequest {
                    name: Some("leaf".to_string()),
                    weight: Some(1.0),
                    max_order: Some(8),
                    backend: RATE_BACKEND_ROSA.to_string(),
                    mixture_spec: None,
                    method: None,
                    depth: None,
                    memory_mb: None,
                    hash_bits: None,
                    min_len: None,
                    max_len: None,
                    gap_min: None,
                    gap_max: None,
                    base_mix: None,
                    confidence_scale: None,
                }],
            };
        }
        MixtureSpecRequest {
            kind: "switching".to_string(),
            schedule: Some("theorem".to_string()),
            alpha: None,
            decay: None,
            experts: vec![MixtureExpertRequest {
                name: Some(format!("nested_{depth}")),
                weight: Some(1.0),
                max_order: None,
                backend: RATE_BACKEND_MIXTURE.to_string(),
                mixture_spec: Some(nested_spec(depth - 1)),
                method: None,
                depth: None,
                memory_mb: None,
                hash_bits: None,
                min_len: None,
                max_len: None,
                gap_min: None,
                gap_max: None,
                base_mix: None,
                confidence_scale: None,
            }],
        }
    }

    #[test]
    fn mixture_parser_rejects_excessive_nesting_depth() {
        let raw = nested_spec(infotheory::MAX_MIXTURE_NESTING + 1);
        match parse_mixture_spec_request(&raw) {
            Ok(_) => panic!("depth overflow should fail"),
            Err(err) => assert!(err.contains("nesting too deep")),
        }
    }

    #[test]
    fn hosted_rwkv_cfg_rate_backend_parses() {
        let mut req = base_request();
        req.rate_backend = Some(RATE_BACKEND_RWKV7.to_string());
        req.method = Some(DEFAULT_HOSTED_RWKV_METHOD.to_string());
        let parsed = parse_rate_backend(&req).expect("rwkv7 backend should parse");
        match parsed {
            infotheory::RateBackend::Rwkv7Method { .. } => {}
            _ => panic!("expected rwkv7 method backend"),
        }
    }

    #[test]
    fn hosted_mamba_cfg_rate_backend_parses() {
        let mut req = base_request();
        req.rate_backend = Some(RATE_BACKEND_MAMBA.to_string());
        req.method = Some(DEFAULT_HOSTED_MAMBA_METHOD.to_string());
        let parsed = parse_rate_backend(&req).expect("mamba backend should parse");
        match parsed {
            infotheory::RateBackend::MambaMethod { .. } => {}
            _ => panic!("expected mamba method backend"),
        }
    }
}

#[wasm_bindgen]
pub fn run_operation(request: JsValue) -> JsValue {
    let parsed: Result<Value, _> = serde_wasm_bindgen::from_value(request);
    let raw = match parsed {
        Ok(v) => v,
        Err(err) => {
            let err_val = ErrorResponse {
                ok: false,
                error: format!("invalid request: {err}"),
            };
            return to_js_value(&err_val);
        }
    };

    let op = raw
        .get("op")
        .and_then(Value::as_str)
        .unwrap_or_default()
        .trim()
        .to_ascii_lowercase();

    if op.starts_with("aixi_demo_") {
        return match aixi_demo::handle_request(raw) {
            Ok(response) => to_js_value(&response),
            Err(err) => unsupported(&err),
        };
    }

    let req: OperationRequest = match serde_json::from_value(raw) {
        Ok(v) => v,
        Err(err) => {
            let err_val = ErrorResponse {
                ok: false,
                error: format!("invalid request: {err}"),
            };
            return to_js_value(&err_val);
        }
    };

    let x = as_bytes(&req.file1);
    let y = req.file2.as_deref().map(as_bytes).unwrap_or_default();
    let max_order = parse_max_order(&req);

    if req.op.trim().eq_ignore_ascii_case("batch") {
        return unsupported("batch must be handled by the JavaScript wrapper");
    }

    let ctx = (|| -> Result<infotheory::InfotheoryCtx, String> {
        let rate_backend = parse_rate_backend(&req)?;
        let compression_backend = parse_compression_backend(&req, &rate_backend)?;
        Ok(infotheory::InfotheoryCtx::new(
            rate_backend,
            compression_backend,
        ))
    })();
    let ctx = match ctx {
        Ok(v) => v,
        Err(err) => return unsupported(&err),
    };

    let compute = || -> Result<OperationResponse, String> {
        let op = req.op.trim().to_ascii_lowercase();
        let value = match op.as_str() {
            "h" | "entropy" => {
                if max_order == 0 {
                    infotheory::marginal_entropy_bytes(&x)
                } else {
                    ctx.entropy_rate_bytes(&x, max_order)
                }
            }
            "entropy_rate" | "h_rate" => ctx.entropy_rate_bytes(&x, max_order),
            "joint_entropy" | "h_xy" => {
                if max_order == 0 {
                    infotheory::joint_marginal_entropy_bytes(&x, &y)
                } else {
                    ctx.joint_entropy_rate_bytes(&x, &y, max_order)
                }
            }
            "ce" | "conditional_entropy" => ctx.conditional_entropy_bytes(&x, &y, max_order),
            "xe" | "cross_entropy" => ctx.cross_entropy_bytes(&x, &y, max_order),
            "mi" | "mutual_info" => ctx.mutual_information_bytes(&x, &y, max_order),
            "id" | "intrinsic_dep" => ctx.intrinsic_dependence_bytes(&x, max_order),
            "ned" => ctx.ned_bytes(&x, &y, max_order),
            "ned_cons" => ctx.ned_cons_bytes(&x, &y, max_order),
            "nte" => ctx.nte_bytes(&x, &y, max_order),
            "rt" | "resistance" => ctx.resistance_to_transformation_bytes(&x, &y, max_order),
            "tvd" => infotheory::tvd_bytes(&x, &y, max_order),
            "nhd" => infotheory::nhd_bytes(&x, &y, max_order),
            "kl" | "kl_divergence" => infotheory::d_kl_bytes(&x, &y),
            "js" | "js_divergence" => infotheory::js_div_bytes(&x, &y),
            "ncd" | "ncd_vitanyi" | "ncd_sym" | "ncd_sym_vitanyi" | "ncd_cons" | "ncd_sym_cons" => {
                let variant = if op == "ncd_sym" {
                    infotheory::NcdVariant::SymVitanyi
                } else if op == "ncd_sym_vitanyi" {
                    infotheory::NcdVariant::SymVitanyi
                } else if op == "ncd_cons" {
                    infotheory::NcdVariant::Cons
                } else if op == "ncd_sym_cons" {
                    infotheory::NcdVariant::SymCons
                } else {
                    parse_variant(req.variant.as_deref())
                };
                ctx.ncd_bytes(&x, &y, variant)
            }
            other => return Err(format!("unsupported op '{other}'")),
        };

        Ok(OperationResponse {
            ok: true,
            op,
            result: value,
            details: "computed via infotheory wasm bindings".to_string(),
        })
    };

    match compute() {
        Ok(response) => to_js_value(&response),
        Err(err) => to_js_value(&ErrorResponse {
            ok: false,
            error: err,
        }),
    }
}
