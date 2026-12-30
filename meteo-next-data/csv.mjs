const DATA_MAX_BYTES=64*1024*1024,DATA_MAX_ROWS=300000;const dataLimit=m=>new Error(m);function finishSteps(g){let n;do{n=g.next()}while(!n.done);return n.value}
    function parseCSDateTime(dateStr, timeStr, yearState) {
      try {
        const reusable = yearState && typeof dateStr === "string";
        let dp;
        if (reusable && yearState.dateText === dateStr) {
          dp = yearState.dateParts;
        } else {
          const d = String(dateStr).trim().replace(/[\s\u00A0\u200B]+/g, "");
          dp = /^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}|\d{2}))?\.?$/.exec(d);
          if (reusable) {
            // Cache the syntax only. Year inference and calendar validation
            // still depend on the timestamp and prior accepted row.
            yearState.dateText = dateStr;
            yearState.dateParts = dp;
          }
        }
        const tp = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(String(timeStr ?? "").replace(/[\s\u00A0]+/g, ""));
        if (!dp || !tp) return null;
        const day = +dp[1], mon = +dp[2] - 1;
        const hrs = +tp[1], mins = +tp[2], secs = +(tp[3] || 0);
        if (day < 1 || day > 31 || mon < 0 || mon > 11 || hrs > 23 || mins > 59 || secs > 59) return null;
        let yr = dp[3] ? +dp[3] : (yearState ? yearState.inferredYear : new Date().getFullYear());
        if (dp[3]?.length === 2) yr += 2000;
        let dt = new Date(yr, mon, day, hrs, mins, secs);
        if (!dp[3] && yearState && dt.getTime() > yearState.lastDt.getTime() + 5 * 86400000) {
          yr--;
          dt = new Date(yr, mon, day, hrs, mins, secs);
        }
        // Date normalizes impossible calendar/time values; reject that rollover.
        if (dt.getFullYear() !== yr || dt.getMonth() !== mon || dt.getDate() !== day ||
          dt.getHours() !== hrs || dt.getMinutes() !== mins || dt.getSeconds() !== secs) return null;
        if (yearState) { yearState.inferredYear = yr; yearState.lastDt = dt; }
        return dt;
      } catch (e) { return null; }
    }

    const CSV_SENSOR_FIELDS = ["temp", "pressure", "hum", "rainInc", "rain", "tank", "voltage"];
    const CSV_SENSOR_LABELS = ["Teplota", "Tlak", "Vlhkost", "Přírůstek deště", "Čítač deště", "Nádrž", "Napětí"];
    // CSV is a measurement contract; a parseFloat prefix such as "12bad" is
    // not a value. Keep the more permissive legacy MQTT/settings parser separate.
    const CSV_UNITS = [/°C$/i, /hPa$/i, /%$/, /mm$/i, /mm$/i, /mm$/i, /^v|v$/ig];
    const CSV_DECIMAL = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/;
    function csvSensor(value, field) {
      if (!value) return null;
      let text = value;
      if (!CSV_DECIMAL.test(text)) {
        text = (field === 6 ? stripQ(text) : text.trim()).replace(CSV_UNITS[field], "").trim();
        if (/[ \u00A0\u202F\u2009]/.test(text)) {
          // Localized thousands are fine; joining arbitrary digits ("1 2") is not.
          if (!/^[+-]?\d+(?:[ \u00A0\u202F\u2009]\d{3})*(?:[ \u00A0\u202F\u2009]?[,.]\d+)?$/.test(text)) return null;
          text = text.replace(/[ \u00A0\u202F\u2009]/g, "");
        }
        if (!CSV_DECIMAL.test(text)) return null;
      }
      const n = Number(text.replace(",", "."));
      return Number.isFinite(n) ? n : null;
    }
    function hasCSVMeasurements(validation) {
      return validation.complete && validation.sensors.some(sensor => sensor.valid > 0);
    }
    // A displayed minute and rounded values do not identify a physical sample.
    // Count exact cell matches as ambiguous, never collapse them. Only ties
    // need a composite key; the transient index is not stored in the report.
    function repeatedCSVRecord(seen, time, cells) {
      let bucket = seen.get(time);
      if (!bucket) { seen.set(time, cells); return false; }
      if (Array.isArray(bucket)) {
        bucket = new Set([JSON.stringify(bucket)]);
        seen.set(time, bucket);
      }
      const key = JSON.stringify(cells);
      if (bucket.has(key)) return true;
      bucket.add(key);
      return false;
    }
    const CSV_REJECTION_LABELS = { DATE_MISSING: "Chybějící nebo nečitelný údaj data", DATETIME_INVALID: "Neplatné datum nebo čas", ROW_SHORT: "Chybí sloupce měření" };
    const CSV_REJECTION_SAMPLE_LIMIT = 8;
    function newCSVValidation(scope = "unknown") {
      return { scope, checkedAt: Date.now(), complete: false, failure: null, total: 0, empty: 0, leading: 0,
        accepted: 0, rejected: 0, duplicates: 0, reasons: { DATE_MISSING: 0, DATETIME_INVALID: 0, ROW_SHORT: 0 }, samples: [],
        sensors: CSV_SENSOR_FIELDS.map(() => ({ valid: 0, empty: 0, invalid: 0 })) };
    }
    function parseHistoryCSV(text, validation = null) {
      // Logical positions include blank records, but a newline inside a quoted
      // note belongs to its original record. Temporary numbers never enter store.
      const scan = validation ? { count: 0, numbers: [] } : null;
      return parseHistoryRows(parseCSV(text,Infinity,scan),scan,validation);
    }
    function parseHistoryRows(records,scan,validation) {
      return finishSteps(parseHistoryRowSteps(records,scan,validation));
    }
    function* parseHistoryRowSteps(records,scan,validation, cooperativeSort = false) {
      let retained = 0;
      const lines=[];
      for(let index=0;index<records.length;index++){
        if(index && (index & 255)===0)yield;
        const row=records[index],nonempty=row.some(value=>value.trim()!=="");
        if(nonempty){if(scan)scan.numbers[retained++]=scan.numbers[index];lines.push(row);}
      }
      if (scan) {
        scan.numbers.length = lines.length;
        validation.total = scan.count;
        validation.empty = scan.count - lines.length;
      }

      // Autodetekce: přeskočit řádky dokud první sloupec nevypadá jako datum "27." apod.
      let dataStart = 0;
      for (let i = 0; i < Math.min(lines.length, 4); i++) {
        const c0 = stripQ(lines[i][0]);
        if (/^\d{1,2}\.\d{0,2}/.test(c0)) { dataStart = i; break; }
        dataStart = i + 1;
      }
      if (validation) validation.leading = dataStart;

      const rejected = (index, code) => {
        if (!validation) return;
        validation.rejected++;
        validation.reasons[code]++;
        if (validation.samples.length < CSV_REJECTION_SAMPLE_LIMIT)
          validation.samples.push({ record: scan.numbers[index], code });
      };

      const parsed = [];
      const seen = validation ? new Map() : null;
      let hasReadings = false;
      const yearState = {
        lastDt: new Date(),
        inferredYear: new Date().getFullYear(),
        dateText: null,
        dateParts: null
      };

      for (let i = dataStart; i < lines.length; i++) {
        if(i>dataStart && ((i-dataStart) & 255)===0)yield;
        const c = lines[i];
        const ds = stripQ(c[0]), ts2 = stripQ(c[1]);
        if (!ds || !/\d/.test(ds)) { rejected(i, "DATE_MISSING"); continue; }
        if (c.length < 3) { rejected(i, "ROW_SHORT"); continue; }
        const ts = parseCSDateTime(ds, ts2, yearState);
        if (!ts || isNaN(ts.getTime())) { rejected(i, "DATETIME_INVALID"); continue; }
        const noteRaw = (c[9] || "").trim();
        parsed.push({
          date: ds, time: ts2, ts,
          temp: csvSensor(c[2], 0),
          pressure: csvSensor(c[3], 1),
          hum: csvSensor(c[4], 2),
          rainInc: csvSensor(c[5], 3),
          rain: csvSensor(c[6], 4),
          tank: csvSensor(c[7], 5),
          voltage: csvSensor(c[8], 6),
          note: noteRaw || null
        });
        const row = parsed[parsed.length - 1];
        if (!hasReadings) hasReadings = CSV_SENSOR_FIELDS.some(key => row[key] !== null);
        if (validation) {
          validation.accepted++;
          if (repeatedCSVRecord(seen, ts.getTime(), c)) validation.duplicates++;
          for (let field = 0; field < CSV_SENSOR_FIELDS.length; field++) {
            const bucket = validation.sensors[field];
            if (row[CSV_SENSOR_FIELDS[field]] !== null) bucket.valid++;
            else if (String(c[field + 2] ?? "").trim() === "") bucket.empty++;
            else bucket.invalid++;
          }
        }
      }
      // Only the active large Sheets job opts into cooperative ordering.
      // Direct/cross-station APIs retain their original native stable sort.
      const ordered = cooperativeSort && parsed.length > 10000
        ? yield* stableHistorySortSteps(parsed)
        : parsed.sort((a, b) => b.ts.getTime() - a.ts.getTime());
      if (validation) validation.complete = true;
      // Null rows mark gaps within an otherwise usable history. On their own
      // they must never replace a last known good active or comparison source.
      return hasReadings ? ordered : [];
    }

    function* stableHistorySortSteps(rows) {
      // A few out-of-order readings can leave long descending runs intact.
      // Cap the scan's run metadata and use fixed-width merges on mixed input.
      const maxRuns = 32;
      let runs = [0];
      for (let i = 1; i < rows.length; i++) {
        if ((i & 1023) === 0) yield;
        if (rows[i - 1].ts.getTime() >= rows[i].ts.getTime()) continue;
        if (runs.length === maxRuns) { runs = null; break; }
        runs.push(i);
      }
      if (runs?.length === 1) return rows;
      if (runs) runs.push(rows.length);

      let source = rows, target = new Array(rows.length), work = 0;
      for (let width = 1; runs ? runs.length > 2 : width < rows.length; width *= 2) {
        let nextBoundary = 1;
        for (let start = 0, boundary = 1; start < rows.length; boundary += 2) {
          const middle = runs ? runs[boundary] : Math.min(start + width, rows.length);
          const end = runs ? runs[boundary + 1] ?? rows.length : Math.min(start + 2 * width, rows.length);
          let left = start, right = middle;
          for (let out = start; out < end; out++) {
            if ((++work & 1023) === 0) yield;
            // Left wins equal times, preserving original CSV order exactly.
            target[out] = right >= end || (left < middle && source[left].ts.getTime() >= source[right].ts.getTime())
              ? source[left++] : source[right++];
          }
          // Merged boundaries overwrite only the already consumed entries.
          if (runs) runs[nextBoundary++] = end;
          start = end;
        }
        if (runs) runs.length = nextBoundary;
        const swap = source; source = target; target = swap;
      }
      return source;
    }

    function stripQ(s = "") { return String(s).replace(/^["'\s]+|["'\s]+$/g, ""); }

    function splitCSV(line) {
      return parseCSV(line, 1)[0] || [];
    }

    function parseCSV(text, limit = Infinity, scan = null) { return finishSteps(parseCSVSteps(text,limit,scan)); }
    function* parseCSVSteps(text, limit = Infinity, scan = null) {
      const input = String(text).replace(/^\uFEFF/, "");
      if (input.length > DATA_MAX_BYTES) throw dataLimit("CSV přesahuje limit 64 MiB");
      const records = [];
      let row = [], value = "", quoted = false, afterQuote = false, cells = 0;
      const field = () => {
        if (row.length >= 64 || ++cells > 3000000) throw dataLimit("CSV překračuje limit sloupců nebo buněk");
        row.push(value); value = ""; afterQuote = false;
      };
      const record = () => {
        if (scan) scan.count++;
        const present = row.length > 0 || value !== "" || afterQuote;
        field();
        if (present) {
          if (records.length >= DATA_MAX_ROWS) throw dataLimit("CSV překračuje limit 300000 řádků");
          records.push(row);
          if (scan) scan.numbers.push(scan.count);
        }
        row = [];
        return records.length >= limit;
      };
      let work=0;
      for (let i = 0; i < input.length; i++) {
        if((++work & 8191)===0)yield;
        const c = input[i];
        if (quoted) {
          if (c === '"') {
            if (input[i + 1] === '"') { value += '"'; i++; }
            else { quoted = false; afterQuote = true; }
          } else value += c;
        } else if (c === ',') field();
        else if (c === '\r' || c === '\n') {
          if (record()) return records;
          if (c === '\r' && input[i + 1] === '\n') i++;
        } else if (afterQuote) {
          if (c !== ' ' && c !== '\t') throw new Error("CSV: text za uzavřenými uvozovkami");
        } else if (c === '"') {
          if (value !== "") throw new Error("CSV: neočekávané uvozovky");
          quoted = true;
        } else value += c;
        if (value.length > 16384) throw dataLimit("Pole CSV přesahuje limit 16384 znaků");
      }
      if (quoted) throw new Error("CSV: neuzavřené uvozovky");
      if (row.length || value !== "" || afterQuote) record();
      return records;
    }

export {parseHistoryCSV,newCSVValidation,hasCSVMeasurements};

// Content-Length may be absent or describe compressed bytes. Bound the
// actual stream before decoding each chunk and keep UTF-8 state across reads.
export async function readCSVResponse(response,maxBytes=DATA_MAX_BYTES){
 const tooLarge=()=>dataLimit('CSV překračuje limit '+(maxBytes===DATA_MAX_BYTES?'64 MiB':maxBytes+' B')+'.');
 if(Number(response.headers?.get?.('content-length'))>maxBytes){
  try{await response.body?.cancel();}catch{}
  throw tooLarge();
 }
 if(!response.body?.getReader){
  const text=await response.text();
  if(text.length>maxBytes||new TextEncoder().encode(text).byteLength>maxBytes)throw tooLarge();
  return text;
 }
 const decoder=new TextDecoder(),reader=response.body.getReader();
 let size=0,text='';
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)return text+decoder.decode();
   size+=value.byteLength;
   if(size>maxBytes)throw tooLarge();
   text+=decoder.decode(value,{stream:true});
  }
 }catch(error){
  try{await reader.cancel();}catch{}
  throw error;
 }finally{reader.releaseLock();}
}

// Keep large export parsing responsive and cancel it when switching stations.
export async function parseHistoryCSVCooperative(text,validation,signal){
 if(text.length<200000)return parseHistoryCSV(text,validation);
 const scan={count:0,numbers:[]};
 const run=async iterator=>{
  try{
   while(!signal?.aborted){
    const until=performance.now()+7;
    do{
     const step=iterator.next();
     if(step.done)return step.value;
    }while(performance.now()<until);
    await new Promise(resolve=>setTimeout(resolve,0));
   }
   return null;
  }finally{iterator.return();}
 };
 const records=await run(parseCSVSteps(text,Infinity,scan));
 return records?await run(parseHistoryRowSteps(records,scan,validation,true)):null;
}
