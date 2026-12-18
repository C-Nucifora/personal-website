// The public virtual CAN example defines Count as an unsigned byte with
// multiplier 2 and offset 1. The page only needs that one signal.
(function () {
  const form = document.querySelector(".m1-byte");
  const bits = form.querySelector("fieldset");
  const hex = form.querySelector("[data-hex]");
  const equation = form.querySelector("[data-equation]");
  const count = form.querySelector("[data-count]");

  function decode() {
    let byte = 0;
    for (const bit of bits.elements) {
      if (bit.checked) byte += Number(bit.value);
    }
    hex.textContent = "0x" + byte.toString(16).toUpperCase().padStart(2, "0");
    equation.textContent = byte + " × 2 + 1";
    count.textContent = String(byte * 2 + 1);
  }

  bits.addEventListener("change", decode);
  form.querySelector("button").addEventListener("click", () => {
    form.reset();
    decode();
  });
  bits.disabled = false;
  form.querySelector(".m1-byte-actions").hidden = false;
  window.addEventListener("pageshow", decode);
  decode();
})();
