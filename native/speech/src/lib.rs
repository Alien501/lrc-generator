//! TinyASR for the browser. Its C functions (tinyasr_load, tinyasr_file_*) come from the crate's c-api feature; this
//! adds the memory the page copies model bytes, audio and strings into.
#![allow(unsafe_code)]

pub use tinyasr;

/// n bytes, 16-byte aligned so f32 audio and model files fit.
#[unsafe(no_mangle)]
pub extern "C" fn speech_alloc(n: usize) -> *mut u8 {
    let layout = core::alloc::Layout::from_size_align(n.max(1), 16).unwrap();
    // SAFETY: the layout has a nonzero size.
    unsafe { std::alloc::alloc(layout) }
}

/// # Safety
/// p came from speech_alloc(n).
#[unsafe(no_mangle)]
pub unsafe extern "C" fn speech_free(p: *mut u8, n: usize) {
    let layout = core::alloc::Layout::from_size_align(n.max(1), 16).unwrap();
    // SAFETY: as the caller promises.
    unsafe { std::alloc::dealloc(p, layout) }
}
