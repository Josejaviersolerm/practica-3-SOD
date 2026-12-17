const KUNNA_URL =
    process.env.KUNNA_URL ||
    'https://api.kunna.io/openapi/measurements/query/data/aggregation';
const TOKEN = process.env.TOKEN;
const ALIAS = process.env.KUNNA_ALIAS || '6339566';

async function acquireSample() {
    const now = new Date();
    const targetDate = new Date(now);
    if (now.getHours() >= 23) {
        targetDate.setDate(targetDate.getDate() + 1);
    }

    const timeEnd = new Date(targetDate);
    timeEnd.setDate(timeEnd.getDate() - 1);

    const timeStart = new Date(timeEnd);
    timeStart.setDate(timeStart.getDate() - 3);

    const response = await fetch(KUNNA_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-token-open-api': TOKEN
        },
        body: JSON.stringify({
            time_range: {
                start: timeStart.toISOString(),
                end: timeEnd.toISOString()
            },
            aggregation: {
                operations: 'sum',
                interval_minutes: 1440,
                group_by: 'device_id'
            },
            filters: [
                { field: 'device_id', values: [ALIAS] },
                { field: 'magnitude', values: ['electricityfacility'] }
            ],
            export_format: 'json'
        })
    });

    if (!response.ok) {
        throw new Error(`KUNNA_BAD_STATUS:${response.status}`);
    }

    const data = await response.json();
    const records = data?.data?.records;
    if (!Array.isArray(records)) {
        throw new Error('KUNNA_INVALID_RESULT');
    }

    const sortedRecords = records
        .map((row) => ({
            timestamp: row.timestamp,
            consumption: Number(row.value)
        }))
        .filter((item) => item.timestamp && !Number.isNaN(item.consumption))
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    if (sortedRecords.length < 3) {
        throw new Error('KUNNA_NOT_ENOUGH_MEASUREMENTS');
    }

    const measurements = sortedRecords.slice(0, 3).map((item) => ({
        timestamp: new Date(item.timestamp),
        consumption: item.consumption
    }));

    const features = [
        measurements[0].consumption,
        measurements[1].consumption,
        measurements[2].consumption,
        targetDate.getHours(),
        targetDate.getDay(),
        targetDate.getMonth() + 1,
        targetDate.getDate()
    ];

    return {
        source: 'KUNNA',
        deviceld: ALIAS,
        magnitude: 'electricityfacility',
        metric: 'kWh',
        timeStart,
        timeEnd,
        predictionDate: targetDate,
        measurements,
        features,
        featureCount: features.length
    };
}

module.exports = {
    acquireSample,
    getFeatures: acquireSample
};
