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
})
