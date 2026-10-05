package com.first.labexam.dto;

import java.util.List;

public class GenerateTestOutputsResponse {

    private boolean success;
    private String message;
    private List<GeneratedOutputDTO> outputs;

    public GenerateTestOutputsResponse() {
    }

    public GenerateTestOutputsResponse(boolean success, String message, List<GeneratedOutputDTO> outputs) {
        this.success = success;
        this.message = message;
        this.outputs = outputs;
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public List<GeneratedOutputDTO> getOutputs() {
        return outputs;
    }

    public void setOutputs(List<GeneratedOutputDTO> outputs) {
        this.outputs = outputs;
    }
}
