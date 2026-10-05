package com.first.labexam.dto;

import java.util.List;

public class GenerateTestOutputsRequest {

    private String language;
    private String referenceCode;
    private List<String> inputs;

    public GenerateTestOutputsRequest() {
    }

    public GenerateTestOutputsRequest(String language, String referenceCode, List<String> inputs) {
        this.language = language;
        this.referenceCode = referenceCode;
        this.inputs = inputs;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public String getReferenceCode() {
        return referenceCode;
    }

    public void setReferenceCode(String referenceCode) {
        this.referenceCode = referenceCode;
    }

    public List<String> getInputs() {
        return inputs;
    }

    public void setInputs(List<String> inputs) {
        this.inputs = inputs;
    }
}
