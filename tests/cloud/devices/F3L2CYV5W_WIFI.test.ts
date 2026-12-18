import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import DUT from '@/cloud/devices/F3L2CYV5W_WIFI'
import type { Metadata } from '@/cloud/thinq'
import { MockHAConnection, MockThinq1Device } from '@/tests/helpers/mocks'

const DEVICE_ID = 'test-id'
const MODEL_ID = 'F3L2CYV5W_WIFI'
const META: Metadata = { modelId: MODEL_ID, modelName: MODEL_ID }

// Captured from a WM3700HWA in bridge mode while operating it from its own panel.
const JUST_ON = 'BQAAAAAAAAAAAAAAAAAAAAAAAQA7MgAA'
const OFF = 'AAABAAD+AAAAAAAAAAAAAAAAAQU7MgAA'
const NORMAL = 'BQEFAQUGAAMEBAIAAAAAAAAAAQA7MgAA'
const HEAVY_DUTY_EXTRA_RINSE = 'BQIeAh4FAAUFBBIAAABAAAAAAQA7MgAA'
const PRE_WASH = 'BQEUARQGAAMEBAIAAAAIAAAAAQA7MgAA'
const COLD_WASH = 'BQEZARkGAAMEAgIAAAAAEAAAAQA7MgAA'
const NO_SPIN = 'BQA1ADUGAAMBBgIAAAAAAAAAAQA7MgAA'
const REMOTE_START = 'BQEFAQUGAAMEBgIAAAAAgAAAAQA7MgAA'

// [course, minutes, soil, spin, temperature, steam, status], one per dial position
const DIAL: [string, number, string, string, string, string, string][] = [
    ['Bright Whites', 72, 'Normal', 'High', 'Hot', 'OFF', 'BQEMAQwHAAMEBgMAAAAAAAAAAAA7MgAA'],
    ['Perm. Press', 59, 'Normal', 'Medium', 'Warm', 'OFF', 'BQA7ADsIAAMDBAIAAAAAAAAAAAA7MgAA'],
    ['Delicates', 41, 'Normal', 'Medium', 'Cold', 'OFF', 'BQApACkJAAMDAgIAAAAAAAAAAAA7MgAH'],
    ['Towels', 61, 'Normal', 'Extra High', 'Warm', 'OFF', 'BQEBAQEKAAMFBAMAAAAAAAAAAAA7MgAA'],
    ['Speed Wash', 15, 'Light', 'Extra High', 'Hot', 'OFF', 'BQAPAA8LAAEFBgEAAAAAAAAAAAA7MgAH'],
    ['Downloaded', 35, 'Light', 'Low', 'Cold', 'OFF', 'BQAjACMMAAECAgIAAAAAAAAAAAA7MgoH'],
    ['Tub Clean', 89, 'None', 'Medium', 'None', 'ON', 'BQEdAR0BAAADAAIAAAAEAAAAAAA7MgAA'],
    ['Allergiene', 129, 'None', 'High', 'None', 'ON', 'BQIJAgkCAAAEAAIAAAAEAAAAAAA7MgAA'],
    ['Sanitary', 116, 'Normal', 'High', 'Extra Hot', 'OFF', 'BQE4ATgDAAMEBwMAAAAAAAAAAAA7MgAA'],
    ['Bedding', 56, 'Normal', 'Medium', 'Warm', 'OFF', 'BQA4ADgEAAMDBAIAAAAAAAAAAQA7MgAH'],
    ['Heavy Duty', 141, 'Heavy', 'Extra High', 'Warm', 'OFF', 'BQIVAhUFAAUFBAIAAAAAAAAAAQA7MgAA'],
]

function setup() {
    const ha = new MockHAConnection()
    const dev = new DUT(ha.asConnection(), new MockThinq1Device(DEVICE_ID, META), META)
    return (status: string) => {
        dev.onStatus(Buffer.from(status, 'base64'))
        return ha.devices[DEVICE_ID].properties
    }
}

describe(MODEL_ID, () => {
    test('switched on, no course selected', () => {
        const props = setup()(JUST_ON)
        assert.equal(props.status, 'Initial')
        assert.equal(props.course, 'None')
        assert.equal(props.error, 'OK')
        assert.equal(props.tub_clean_count, 50)
    })

    test('off', () => {
        const props = setup()(OFF)
        assert.equal(props.status, 'Off')
        assert.equal(props.remaining_time, 0)
        assert.equal(props.course, 'None')
    })

    test('Normal', () => {
        const props = setup()(NORMAL)
        assert.equal(props.course, 'Normal')
        assert.equal(props.remaining_time, 65)
        assert.equal(props.initial_time, 65)
        assert.equal(props.soil, 'Normal')
        assert.equal(props.spin, 'High')
        assert.equal(props.temperature, 'Warm')
        assert.equal(props.extra_rinse, 'OFF')
    })

    test('Heavy Duty with Extra Rinse', () => {
        const props = setup()(HEAVY_DUTY_EXTRA_RINSE)
        assert.equal(props.course, 'Heavy Duty')
        assert.equal(props.remaining_time, 150)
        assert.equal(props.soil, 'Heavy')
        assert.equal(props.spin, 'Extra High')
        assert.equal(props.temperature, 'Warm')
        assert.equal(props.extra_rinse, 'ON')
        assert.equal(props.steam, 'OFF')
        assert.equal(props.remote_start, 'OFF')
    })

    for (const [course, minutes, soil, spin, temperature, steam, status] of DIAL) {
        test(course, () => {
            const props = setup()(status)
            assert.equal(props.course, course)
            assert.equal(props.remaining_time, minutes)
            assert.equal(props.soil, soil)
            assert.equal(props.spin, spin)
            assert.equal(props.temperature, temperature)
            assert.equal(props.steam, steam)
        })
    }

    test('options', () => {
        const receive = setup()
        assert.equal(receive(PRE_WASH).pre_wash, 'ON')
        assert.equal(receive(COLD_WASH).pre_wash, 'OFF')
        assert.equal(receive(COLD_WASH).cold_wash, 'ON')
        assert.equal(receive(NO_SPIN).spin, 'No Spin')
        assert.equal(receive(REMOTE_START).remote_start, 'ON')
        assert.equal(receive(NORMAL).remote_start, 'OFF')
    })
})
